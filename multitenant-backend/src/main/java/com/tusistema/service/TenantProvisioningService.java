package com.tusistema.service;

import com.tusistema.model.ProvisioningStatus;
import com.tusistema.model.TenantRecord;
import com.tusistema.model.TenantRegistrationRequest;
import com.tusistema.model.TenantStatus;
import com.tusistema.repository.TenantRepository;
import com.tusistema.sla.SlaPolicyRepository;
import com.tusistema.tenant.domain.CountryLocaleMapper;
import org.springframework.core.io.ClassPathResource;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.core.publisher.Sinks;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Service
public class TenantProvisioningService {

    private final DatabaseClient databaseClient;
    private final TenantRepository tenantRepository;
    private final SlaPolicyRepository slaPolicyRepository;
    private final String initScript;
    private final Map<String, Sinks.Many<ProvisioningStatus>> sinks = new ConcurrentHashMap<>();

    public TenantProvisioningService(DatabaseClient databaseClient, TenantRepository tenantRepository,
                                     SlaPolicyRepository slaPolicyRepository) {
        this.databaseClient = databaseClient;
        this.tenantRepository = tenantRepository;
        this.slaPolicyRepository = slaPolicyRepository;
        this.initScript = loadInitScript();
    }

    public Flux<ProvisioningStatus> stream(String tenantId) {
        Sinks.Many<ProvisioningStatus> sink = Sinks.many().replay().all();
        sinks.put(tenantId, sink);
        return sink.asFlux();
    }

    public Mono<TenantRecord> provision(TenantRegistrationRequest request) {
        String tenantId = request.slug();
        TenantRecord record = new TenantRecord(
                null, request.slug(), "tenant_" + request.slug(),
                TenantStatus.ACTIVE, null, request.slug(), request.nombre(),
                request.pais(), null, request.moneda(), request.zonaHoraria(),
                null, null, null,
                0L, 5_368_709_120L,
                0, 10000
        );

        emit(tenantId, "INIT", 5, "Iniciando provisionamiento...");

        return tenantRepository.save(record)
                .flatMap(saved -> {
                    emit(tenantId, "SAVED", 15, "Registro del inquilino creado");
                    return createSchema(saved).thenReturn(saved);
                })
                .flatMap(saved -> {
                    emit(tenantId, "SCHEMA", 40, "Esquema de base de datos creado");
                    return initializeSchema(saved).thenReturn(saved);
                })
                .flatMap(saved -> {
                    emit(tenantId, "TABLES", 70, "Tablas inicializadas correctamente");
                    return slaPolicyRepository.insertDefaults(saved.schema()).thenReturn(saved);
                })
                .flatMap(saved -> {
                    emit(tenantId, "SLA", 80, "Políticas SLA preconfiguradas");
                    return saveTenantLocale(request).thenReturn(saved);
                })
                .flatMap(saved -> {
                    emit(tenantId, "MODULE", 85, "Módulos inicializados");
                    return seedModule(saved).thenReturn(saved);
                })
                .doOnSuccess(saved -> {
                    emit(tenantId, "COMPLETED", 100, "Provisionamiento completado exitosamente");
                    completeSink(tenantId);
                })
                .doOnError(e -> {
                    emit(tenantId, "FAILED", 0, "Error: " + e.getMessage());
                    errorSink(tenantId, e);
                })
                .onErrorResume(e -> rollback(record).then(Mono.error(
                        new RuntimeException("Provisioning failed for slug: " + request.slug(), e))));
    }

    private Mono<Void> createSchema(TenantRecord tenant) {
        return databaseClient.sql("CREATE SCHEMA IF NOT EXISTS " + tenant.schema())
                .fetch()
                .rowsUpdated()
                .then();
    }

    private Mono<Void> initializeSchema(TenantRecord tenant) {
        String qualifiedScript = initScript.lines()
                .map(line -> {
                    if (line.matches("(?i)CREATE\\s+TABLE.*")) {
                        return line.replaceFirst("(?i)(CREATE\\s+TABLE\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?)",
                                "$1" + tenant.schema() + ".");
                    }
                    if (line.matches("(?i)INSERT\\s+INTO.*")) {
                        return line.replaceFirst("(?i)(INSERT\\s+INTO\\s+)", "$1" + tenant.schema() + ".");
                    }
                    return line;
                })
                .collect(Collectors.joining("\n"));

        return databaseClient.sql(qualifiedScript)
                .fetch()
                .rowsUpdated()
                .then();
    }

    private Mono<Void> rollback(TenantRecord record) {
        return tenantRepository.delete(record);
    }

    private void emit(String tenantId, String step, int percentage, String message) {
        Sinks.Many<ProvisioningStatus> sink = sinks.get(tenantId);
        if (sink != null) {
            sink.tryEmitNext(new ProvisioningStatus(tenantId, step, percentage, message));
        }
    }

    private void completeSink(String tenantId) {
        Sinks.Many<ProvisioningStatus> sink = sinks.remove(tenantId);
        if (sink != null) {
            sink.tryEmitComplete();
        }
    }

    private void errorSink(String tenantId, Throwable e) {
        Sinks.Many<ProvisioningStatus> sink = sinks.remove(tenantId);
        if (sink != null) {
            sink.tryEmitError(e);
        }
    }

    private Mono<Void> saveTenantLocale(TenantRegistrationRequest request) {
        CountryLocaleMapper.CountryInfo info = CountryLocaleMapper.get(request.pais());
        String idioma = info != null ? info.idioma() : "ES";
        String moneda = request.moneda() != null ? request.moneda() : (info != null ? info.moneda() : "MXN");
        String zonaHoraria = request.zonaHoraria() != null ? request.zonaHoraria() : (info != null ? info.zonaHoraria() : "America/Mexico_City");

        return databaseClient.sql("""
                UPDATE public.tenants
                SET pais = :pais, idioma = :idioma, moneda = :moneda,
                    zona_horaria = :zonaHoraria, nombre = :nombre
                WHERE slug = :slug
                """)
                .bind("pais", request.pais())
                .bind("idioma", idioma)
                .bind("moneda", moneda)
                .bind("zonaHoraria", zonaHoraria)
                .bind("nombre", request.nombre())
                .bind("slug", request.slug())
                .fetch()
                .rowsUpdated()
                .then();
    }

    private Mono<Void> seedModule(TenantRecord tenant) {
        return databaseClient.sql("""
            INSERT INTO public.tenant_modules (tenant_id, module, enabled)
            VALUES (:tid, 'projects', FALSE)
            ON CONFLICT (tenant_id, module) DO NOTHING
            """)
            .bind("tid", tenant.slug())
            .fetch()
            .rowsUpdated()
            .then();
    }

    private String loadInitScript() {
        try {
            var resource = new ClassPathResource("sql/init-tenant.sql");
            try (var reader = new BufferedReader(
                    new InputStreamReader(resource.getInputStream(), StandardCharsets.UTF_8))) {
                return reader.lines().collect(Collectors.joining("\n"));
            }
        } catch (Exception e) {
            throw new IllegalStateException("Failed to load init-tenant.sql", e);
        }
    }
}

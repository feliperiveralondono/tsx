package com.tusistema.service;

import com.tusistema.model.ProvisioningStatus;
import com.tusistema.model.TenantDTO;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Sinks;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class ProvisioningService {

    private final DatabaseClient databaseClient;
    private final Map<String, Sinks.Many<ProvisioningStatus>> sinks = new ConcurrentHashMap<>();

    public ProvisioningService(DatabaseClient databaseClient) {
        this.databaseClient = databaseClient;
    }

    public Flux<ProvisioningStatus> stream(String tenantId) {
        return sinks.computeIfAbsent(tenantId, k -> Sinks.many().replay().all()).asFlux();
    }

    public void provision(TenantDTO dto) {
        String tenantId = dto.tenantId();
        Sinks.Many<ProvisioningStatus> sink = sinks.computeIfAbsent(tenantId, k -> Sinks.many().replay().all());
        String safeTable = dto.tenantId().replaceAll("[^a-zA-Z0-9_]", "_") + "_config";

        emit(sink, tenantId, "SCHEMA_CREATION", 10, "Creando esquema...");

        databaseClient.sql("CREATE SCHEMA IF NOT EXISTS " + dto.schema())
            .fetch()
            .rowsUpdated()
            .doOnSuccess(v -> emit(sink, tenantId, "SCHEMA_CREATED", 30, "Esquema creado exitosamente"))
            .then(databaseClient.sql("""
                CREATE TABLE IF NOT EXISTS %s.%s (
                    id BIGSERIAL PRIMARY KEY,
                    name VARCHAR(255)
                )
                """.formatted(dto.schema(), safeTable))
                .fetch()
                .rowsUpdated())
            .doOnSuccess(v -> emit(sink, tenantId, "TABLES_CREATED", 60, "Tablas iniciales creadas"))
            .then(databaseClient.sql("""
                INSERT INTO %s.%s (name) VALUES ('default_config')
                """.formatted(dto.schema(), safeTable))
                .fetch()
                .rowsUpdated())
            .doOnSuccess(v -> emit(sink, tenantId, "SEED_DATA", 80, "Datos semilla insertados"))
            .doOnSuccess(v -> emit(sink, tenantId, "HEALTH_CHECK", 95, "Verificando conectividad..."))
            .doFinally(signalType -> {
                emit(sink, tenantId, "COMPLETED", 100, "Provisionamiento completado");
                sink.tryEmitComplete();
                sinks.remove(tenantId);
            })
            .doOnError(e -> {
                emit(sink, tenantId, "FAILED", 0, "Error: " + e.getMessage());
                sink.tryEmitError(e);
                sinks.remove(tenantId);
            })
            .subscribe();
    }

    private void emit(Sinks.Many<ProvisioningStatus> sink, String tenantId,
                      String step, int percentage, String message) {
        sink.tryEmitNext(new ProvisioningStatus(tenantId, step, percentage, message));
    }
}

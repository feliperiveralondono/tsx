package com.tusistema.service;

import com.tusistema.model.TenantDTO;
import com.tusistema.model.TenantRecord;
import com.tusistema.model.TenantStatus;
import com.tusistema.model.TenantUpdateDTO;
import com.tusistema.repository.TenantRepository;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@Service
public class LegacyTenantService {

    private final TenantRepository tenantRepository;
    private final DatabaseClient databaseClient;

    public LegacyTenantService(TenantRepository tenantRepository, DatabaseClient databaseClient) {
        this.tenantRepository = tenantRepository;
        this.databaseClient = databaseClient;
    }

    public Flux<TenantRecord> getAllTenants() {
        return tenantRepository.findAll();
    }

    public Mono<TenantRecord> getTenant(Long id) {
        return tenantRepository.findById(id);
    }

    public Mono<TenantRecord> findBySlug(String slug) {
        return databaseClient.sql("SELECT * FROM public.tenants WHERE slug = :slug OR tenant_id = :slug")
            .bind("slug", slug)
            .fetch()
            .one()
                .map(row -> new TenantRecord(
                ((Number) row.get("id")).longValue(),
                (String) row.get("tenant_id"),
                (String) row.get("schema"),
                row.get("status") != null ? TenantStatus.valueOf((String) row.get("status")) : TenantStatus.ACTIVE,
                (String) row.get("health_check_url"),
                (String) row.get("slug"),
                (String) row.get("nombre"),
                (String) row.get("pais"),
                (String) row.get("idioma"),
                (String) row.get("moneda"),
                (String) row.get("zona_horaria"),
                (String) row.get("logo_url"),
                (String) row.get("tipo_documento"),
                (String) row.get("numero_documento"),
                row.get("storage_used_bytes") != null ? ((Number) row.get("storage_used_bytes")).longValue() : 0L,
                row.get("storage_quota_bytes") != null ? ((Number) row.get("storage_quota_bytes")).longValue() : 5_368_709_120L,
                row.get("email_sent_count") != null ? ((Number) row.get("email_sent_count")).intValue() : 0,
                row.get("email_quota") != null ? ((Number) row.get("email_quota")).intValue() : 10000
            ));
    }

    public Mono<TenantRecord> createTenant(TenantDTO dto) {
        TenantRecord record = new TenantRecord(
            null,
            dto.tenantId(),
            dto.schema(),
            TenantStatus.ACTIVE,
            dto.healthCheckUrl(),
            dto.slug() != null ? dto.slug() : dto.tenantId(),
            dto.nombre() != null ? dto.nombre() : dto.tenantId(),
            dto.pais(),
            dto.idioma(),
            dto.moneda(),
            dto.zonaHoraria(),
            null,
            dto.tipoDocumento(),
            dto.numeroDocumento(),
            0L,
            5_368_709_120L,
            0,
            10000
        );
        return tenantRepository.save(record);
    }

    public Mono<TenantRecord> updateTenant(Long id, TenantUpdateDTO dto) {
        return tenantRepository.findById(id)
            .switchIfEmpty(Mono.error(new RuntimeException("Tenant not found: " + id)))
            .flatMap(existing -> {
                TenantRecord updated = new TenantRecord(
                    id,
                    existing.tenantId(),
                    existing.schema(),
                    existing.status(),
                    dto.healthCheckUrl() != null ? dto.healthCheckUrl() : existing.healthCheckUrl(),
                    existing.slug(),
                    dto.nombre() != null ? dto.nombre() : existing.nombre(),
                    dto.pais() != null ? dto.pais() : existing.pais(),
                    dto.idioma() != null ? dto.idioma() : existing.idioma(),
                    dto.moneda() != null ? dto.moneda() : existing.moneda(),
                    dto.zonaHoraria() != null ? dto.zonaHoraria() : existing.zonaHoraria(),
                    dto.logoUrl() != null ? dto.logoUrl() : existing.logoUrl(),
                    dto.tipoDocumento() != null ? dto.tipoDocumento() : existing.tipoDocumento(),
                    dto.numeroDocumento() != null ? dto.numeroDocumento() : existing.numeroDocumento(),
                    existing.storageUsedBytes(),
                    existing.storageQuotaBytes(),
                    existing.emailSentCount(),
                    existing.emailQuota()
                );
                return tenantRepository.save(updated);
            });
    }

    public Mono<Void> deleteTenant(Long id) {
        return tenantRepository.findById(id)
            .switchIfEmpty(Mono.error(new RuntimeException("Tenant not found: " + id)))
            .flatMap(record -> {
                if ("default".equals(record.tenantId())) {
                    return Mono.error(new RuntimeException("Cannot delete default tenant"));
                }
                String schema = record.schema();
                return databaseClient.sql("DROP SCHEMA IF EXISTS " + schema + " CASCADE")
                    .fetch()
                    .rowsUpdated()
                    .onErrorResume(e -> Mono.empty())
                    .then(tenantRepository.deleteById(id));
            });
    }
}

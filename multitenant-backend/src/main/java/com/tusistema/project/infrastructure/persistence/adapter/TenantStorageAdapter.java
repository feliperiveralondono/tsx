package com.tusistema.project.infrastructure.persistence.adapter;

import com.tusistema.project.application.port.out.TenantStoragePort;
import com.tusistema.repository.TenantRepository;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Mono;

@Component
public class TenantStorageAdapter implements TenantStoragePort {

    private final DatabaseClient databaseClient;
    private final TenantRepository tenantRepository;

    public TenantStorageAdapter(DatabaseClient databaseClient,
                                TenantRepository tenantRepository) {
        this.databaseClient = databaseClient;
        this.tenantRepository = tenantRepository;
    }

    @Override
    public Mono<Long> getStorageUsedBytes(String tenantId) {
        return databaseClient.sql(
                "SELECT storage_used_bytes FROM public.tenants WHERE tenant_id = :tenantId")
            .bind("tenantId", tenantId)
            .fetch()
            .one()
            .map(row -> row.get("storage_used_bytes") != null
                ? ((Number) row.get("storage_used_bytes")).longValue() : 0L)
            .defaultIfEmpty(0L);
    }

    @Override
    public Mono<Long> getStorageQuotaBytes(String tenantId) {
        return databaseClient.sql(
                "SELECT storage_quota_bytes FROM public.tenants WHERE tenant_id = :tenantId")
            .bind("tenantId", tenantId)
            .fetch()
            .one()
            .map(row -> row.get("storage_quota_bytes") != null
                ? ((Number) row.get("storage_quota_bytes")).longValue() : 5_368_709_120L)
            .defaultIfEmpty(5_368_709_120L);
    }

    @Override
    public Mono<Void> addStorageBytes(String tenantId, long bytes) {
        return databaseClient.sql(
                "UPDATE public.tenants SET storage_used_bytes = COALESCE(storage_used_bytes, 0) + :bytes WHERE tenant_id = :tenantId")
            .bind("tenantId", tenantId)
            .bind("bytes", bytes)
            .fetch()
            .rowsUpdated()
            .then();
    }

    @Override
    public Mono<Void> subtractStorageBytes(String tenantId, long bytes) {
        return databaseClient.sql(
                "UPDATE public.tenants SET storage_used_bytes = GREATEST(0, COALESCE(storage_used_bytes, 0) - :bytes) WHERE tenant_id = :tenantId")
            .bind("tenantId", tenantId)
            .bind("bytes", bytes)
            .fetch()
            .rowsUpdated()
            .then();
    }
}

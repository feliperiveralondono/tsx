package com.tusistema.project.application.port.out;

import reactor.core.publisher.Mono;

public interface TenantStoragePort {
    Mono<Long> getStorageUsedBytes(String tenantId);
    Mono<Long> getStorageQuotaBytes(String tenantId);
    Mono<Void> addStorageBytes(String tenantId, long bytes);
    Mono<Void> subtractStorageBytes(String tenantId, long bytes);
}

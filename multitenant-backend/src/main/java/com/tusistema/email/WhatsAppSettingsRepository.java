package com.tusistema.email;

import org.springframework.data.r2dbc.repository.R2dbcRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Mono;

@Repository
public interface WhatsAppSettingsRepository extends R2dbcRepository<WhatsAppSettings, Long> {
    Mono<WhatsAppSettings> findByTenantId(String tenantId);
    Mono<WhatsAppSettings> findByTenantIdAndActiveTrue(String tenantId);
}

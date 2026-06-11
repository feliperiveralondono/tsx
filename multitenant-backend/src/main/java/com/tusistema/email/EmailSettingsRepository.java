package com.tusistema.email;

import org.springframework.data.r2dbc.repository.R2dbcRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Mono;

@Repository
public interface EmailSettingsRepository extends R2dbcRepository<EmailSettings, Long> {
    Mono<EmailSettings> findByActiveTrue();
    Mono<EmailSettings> findByTenantIdAndActiveTrue(String tenantId);
    Mono<EmailSettings> findByTenantId(String tenantId);
}

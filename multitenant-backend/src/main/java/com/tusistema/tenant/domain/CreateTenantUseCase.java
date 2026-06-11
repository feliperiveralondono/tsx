package com.tusistema.tenant.domain;

import reactor.core.publisher.Mono;

public interface CreateTenantUseCase {
    Mono<Tenant> execute(CreateTenantCommand command);
}

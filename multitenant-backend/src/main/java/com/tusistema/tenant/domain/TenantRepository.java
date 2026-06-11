package com.tusistema.tenant.domain;

import reactor.core.publisher.Mono;

public interface TenantRepository {

    Mono<Tenant> save(Tenant tenant);

    Mono<Tenant> findById(Long id);

    Mono<Tenant> findBySlug(Slug slug);

    Mono<Boolean> existsBySlug(Slug slug);
}

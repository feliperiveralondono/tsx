package com.tusistema.config;

import reactor.core.publisher.Mono;

public interface TenantResolver {
    Mono<String> resolveTenantId();
}

package com.tusistema.tenant.domain;

import reactor.core.publisher.Mono;

public interface SchemaProvisionerPort {
    Mono<Void> provision(Tenant tenant);
}

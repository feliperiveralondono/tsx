package com.tusistema.project.application.port.out;

import reactor.core.publisher.Mono;

public interface TenantSubscriptionPort {

    Mono<Boolean> isProjectModuleEnabled(String tenantId);
}

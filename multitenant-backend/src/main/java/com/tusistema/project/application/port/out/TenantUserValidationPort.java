package com.tusistema.project.application.port.out;

import com.tusistema.project.domain.model.enums.GlobalRole;
import reactor.core.publisher.Mono;

public interface TenantUserValidationPort {

    Mono<Boolean> userBelongsToTenant(String userId, String tenantId);

    Mono<GlobalRole> getGlobalRoleByUserId(String userId, String tenantId);
}

package com.tusistema.project.infrastructure.persistence.adapter;

import com.tusistema.project.application.port.out.TenantUserValidationPort;
import com.tusistema.project.domain.model.enums.GlobalRole;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Mono;

@Component
public class TenantUserValidationAdapter implements TenantUserValidationPort {

    private final DatabaseClient databaseClient;

    public TenantUserValidationAdapter(DatabaseClient databaseClient) {
        this.databaseClient = databaseClient;
    }

    @Override
    public Mono<Boolean> userBelongsToTenant(String userId, String tenantId) {
        return databaseClient.sql(
                "SELECT COUNT(*) > 0 AS ok FROM public.tenant_users WHERE user_id = :userId AND tenant_id = :tenantId"
            )
            .bind("userId", userId)
            .bind("tenantId", tenantId)
            .fetch()
            .one()
            .map(row -> {
                Object val = row.get("ok");
                if (val instanceof Boolean) return (Boolean) val;
                if (val instanceof Number) return ((Number) val).intValue() > 0;
                return Boolean.parseBoolean(String.valueOf(val));
            });
    }

    @Override
    public Mono<GlobalRole> getGlobalRoleByUserId(String userId, String tenantId) {
        return databaseClient.sql(
                "SELECT global_role FROM public.tenant_users WHERE user_id = :userId AND tenant_id = :tenantId"
            )
            .bind("userId", userId)
            .bind("tenantId", tenantId)
            .fetch()
            .one()
            .map(row -> GlobalRole.valueOf((String) row.get("global_role")))
            .defaultIfEmpty(GlobalRole.VIEWER);
    }
}

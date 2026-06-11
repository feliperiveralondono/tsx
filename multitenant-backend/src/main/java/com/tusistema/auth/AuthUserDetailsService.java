package com.tusistema.auth;

import com.tusistema.service.LegacyTenantService;
import org.springframework.r2dbc.core.DatabaseClient;
import java.util.Arrays;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

@Service
public class AuthUserDetailsService {

    private final DatabaseClient databaseClient;
    private final LegacyTenantService tenantService;

    public AuthUserDetailsService(DatabaseClient databaseClient, LegacyTenantService tenantService) {
        this.databaseClient = databaseClient;
        this.tenantService = tenantService;
    }

    public Mono<UserDetails> findByUsername(String username, String tenantAlias) {
        return tenantService.findBySlug(tenantAlias)
                .switchIfEmpty(Mono.error(new SecurityException("Tenant not found: " + tenantAlias)))
                .flatMap(tenant -> {
                    String schema = tenant.schema();
                    String query = """
                        SELECT u.username, u.password, u.roles
                        FROM %s.users u
                        WHERE u.username = :username
                        """.formatted(schema);

                    return databaseClient.sql(query)
                        .bind("username", username)
                        .fetch()
                        .one()
                        .switchIfEmpty(Mono.error(new SecurityException("User not found in tenant " + schema)))
                        .map(row -> {
                            String password = (String) row.get("password");
                            String rolesStr = (String) row.get("roles");
                            String[] rawRoles = rolesStr != null ? rolesStr.split(",") : new String[0];
                            String[] roles = Arrays.stream(rawRoles)
                                .map(String::trim)
                                .map(r -> r.equals("ADMIN") ? "ADMIN_EMPRESA" : r)
                                .toArray(String[]::new);
                            return User.withUsername(username)
                                .password(password)
                                .roles(roles)
                                .build();
                        });
                });
    }
}

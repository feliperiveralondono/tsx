package com.tusistema.user;

import com.tusistema.model.TenantRecord;
import com.tusistema.service.LegacyTenantService;
import io.jsonwebtoken.Claims;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.util.Map;

@Service
public class PasswordResetService {

    private final DatabaseClient databaseClient;
    private final ActivationTokenUtil activationTokenUtil;
    private final PasswordEncoder passwordEncoder;
    private final NotificationService notificationService;
    private final LegacyTenantService tenantService;
    private final String baseUrl;

    public PasswordResetService(DatabaseClient databaseClient,
                                 ActivationTokenUtil activationTokenUtil,
                                 PasswordEncoder passwordEncoder,
                                 NotificationService notificationService,
                                 LegacyTenantService tenantService,
                                 @Value("${app.base-url}") String baseUrl) {
        this.databaseClient = databaseClient;
        this.activationTokenUtil = activationTokenUtil;
        this.passwordEncoder = passwordEncoder;
        this.notificationService = notificationService;
        this.tenantService = tenantService;
        this.baseUrl = baseUrl;
    }

    public Mono<Void> forgotPassword(ForgotPasswordRequest request) {
        return tenantService.findBySlug(request.tenantAlias())
                .switchIfEmpty(Mono.error(new SecurityException("Empresa no encontrada")))
                .flatMap(tenant -> findUserByEmail(tenant.schema(), request.email())
                        .switchIfEmpty(Mono.error(new SecurityException("Usuario no encontrado")))
                        .flatMap(row -> {
                            long userId = ((Number) row.get("id")).longValue();
                            String username = (String) row.get("username");
                            String nombre = (String) row.get("email");
                            return activationTokenUtil.generatePasswordReset(userId, tenant.schema(), tenant.tenantId())
                                    .flatMap(token -> {
                                        String resetLink = baseUrl + "/reset-password?token=" + token;
                                        return notificationService.sendPasswordResetEmail(
                                                request.email(), username, tenant.tenantId(),
                                                resetLink, tenant.logoUrl()
                                        );
                                    });
                        }));
    }

    public Mono<Void> resetPassword(ResetPasswordRequest request) {
        return activationTokenUtil.validate(request.token())
                .onErrorMap(SecurityException.class, e -> new SecurityException("Token inválido o expirado"))
                .flatMap(claims -> {
                    String type = claims.get("type", String.class);
                    if (!"password_reset".equals(type)) {
                        return Mono.error(new SecurityException("Token inválido o expirado"));
                    }
                    long userId = Long.parseLong(claims.getSubject());
                    String schema = claims.get("schema", String.class);
                    if (schema == null) {
                        return Mono.error(new SecurityException("Token inválido o expirado"));
                    }
                    String encodedPassword = passwordEncoder.encode(request.password());
                    return databaseClient.sql("UPDATE %s.users SET password = :password WHERE id = :id AND enabled = true"
                                    .formatted(schema))
                            .bind("password", encodedPassword)
                            .bind("id", userId)
                            .fetch()
                            .rowsUpdated()
                            .flatMap(updated -> {
                                if (updated == 0) {
                                    return Mono.error(new SecurityException("Usuario no encontrado o inactivo"));
                                }
                                return Mono.empty();
                            });
                });
    }

    public Mono<Void> adminForceResetPassword(String schema, long userId, String newPassword) {
        String encodedPassword = passwordEncoder.encode(newPassword);
        return databaseClient.sql("UPDATE %s.users SET password = :password WHERE id = :id".formatted(schema))
                .bind("password", encodedPassword)
                .bind("id", userId)
                .fetch()
                .rowsUpdated()
                .flatMap(updated -> {
                    if (updated == 0) {
                        return Mono.error(new SecurityException("Usuario no encontrado"));
                    }
                    return Mono.empty();
                });
    }

    public Mono<Void> adminResetPassword(String schema, long userId, String tenantSlug) {
        return databaseClient.sql("SELECT id, username, email FROM %s.users WHERE id = :id".formatted(schema))
                .bind("id", userId)
                .fetch()
                .one()
                .switchIfEmpty(Mono.error(new SecurityException("Usuario no encontrado")))
                .flatMap(row -> {
                    String email = (String) row.get("email");
                    if (email == null || email.isBlank()) {
                        return Mono.error(new SecurityException("El usuario no tiene correo electrónico"));
                    }
                    String username = (String) row.get("username");
                    return activationTokenUtil.generatePasswordReset(userId, schema, tenantSlug)
                            .flatMap(token -> {
                                String resetLink = baseUrl + "/reset-password?token=" + token;
                                return notificationService.sendPasswordResetEmail(
                                        email, username, tenantSlug, resetLink, null
                                );
                            });
                });
    }

    private Mono<Map<String, Object>> findUserByEmail(String schema, String email) {
        return databaseClient.sql("SELECT id, username, email FROM %s.users WHERE username = :email AND enabled = true"
                        .formatted(schema))
                .bind("email", email)
                .fetch()
                .one();
    }
}

package com.tusistema.user;

import com.tusistema.config.TenantContext;
import com.tusistema.model.UserRecord;
import io.jsonwebtoken.Claims;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Map;

@Service
public class UserInviteService {

    private static final Logger log = LoggerFactory.getLogger(UserInviteService.class);
    private final DatabaseClient databaseClient;
    private final ActivationTokenUtil activationTokenUtil;
    private final PasswordEncoder passwordEncoder;
    private final NotificationService notificationService;
    private final String baseUrl;

    public UserInviteService(
            DatabaseClient databaseClient,
            ActivationTokenUtil activationTokenUtil,
            PasswordEncoder passwordEncoder,
            NotificationService notificationService,
            @Value("${app.base-url}") String baseUrl
    ) {
        this.databaseClient = databaseClient;
        this.activationTokenUtil = activationTokenUtil;
        this.passwordEncoder = passwordEncoder;
        this.notificationService = notificationService;
        this.baseUrl = baseUrl;
    }

    public Mono<InviteResult> invite(InviteRequest request) {
        return TenantContext.getTenantId()
                .switchIfEmpty(Mono.error(new SecurityException("Tenant not resolved")))
                .flatMap(tenantId -> inviteToTenant(request, "tenant_" + tenantId, tenantId));
    }

    public Mono<InviteResult> inviteToTenant(InviteRequest request, String schema, String tenantId) {
        Mono<String> inviterName = ReactiveSecurityContextHolder.getContext()
                .map(ctx -> ctx.getAuthentication().getName())
                .defaultIfEmpty("Un administrador");

        return inviterName
            .flatMap(inviter -> ensureUsersTable(schema)
                .then(checkExistingUser(request, schema, tenantId))
                .flatMap(row -> {
                    long userId = ((Number) row.get("id")).longValue();
                    return activationTokenUtil.generate(userId, schema, tenantId)
                            .flatMap(token -> {
                                String tokenHash = sha256(token);
                                return databaseClient.sql(
                                        "UPDATE " + schema + ".users SET activation_token_hash = :hash WHERE id = :id")
                                    .bind("hash", tokenHash)
                                    .bind("id", userId)
                                    .fetch()
                                    .rowsUpdated()
                                    .then(Mono.defer(() -> {
                                        String activationLink = baseUrl + "/activate?token=" + token;
                                        InviteResult result = new InviteResult(userId, request.email(), activationLink);
                                        return notificationService.sendActivationEmail(
                                                request.email(), request.nombre(), inviter, tenantId,
                                                activationLink, "24 horas", request.email()
                                        )
                                        .then(Mono.just(result))
                                        .onErrorResume(e -> {
                                            log.error("Error sending activation email to {}: {}", request.email(), e.getMessage());
                                            return Mono.just(result);
                                        });
                                    }));
                            });
                }));
    }

    private Mono<Map<String, Object>> checkExistingUser(InviteRequest request, String schema, String tenantId) {
        return databaseClient.sql("SELECT id, enabled FROM %s.users WHERE username = :username".formatted(schema))
                .bind("username", request.email())
                .fetch()
                .one()
                .<Map<String, Object>>flatMap(row -> {
                    boolean enabled = (Boolean) row.get("enabled");
                    if (enabled) {
                        return Mono.error(new SecurityException("User already active"));
                    }
                    return Mono.error(new SecurityException("Ya existe una invitación pendiente para este correo"));
                })
                .switchIfEmpty(Mono.defer(() -> databaseClient.sql("""
                        INSERT INTO %s.users (username, password, email, enabled, roles, nombre)
                        VALUES (:username, :password, :email, false, :roles, :nombre)
                        RETURNING id
                        """.formatted(schema))
                        .bind("username", request.email())
                        .bind("password", "")
                        .bind("email", request.email())
                        .bind("roles", request.rol())
                        .bind("nombre", request.nombre())
                        .fetch()
                        .one()
                        .flatMap(row -> {
                            long newId = ((Number) row.get("id")).longValue();
                            return databaseClient.sql("""
                                    INSERT INTO public.tenant_users (user_id, tenant_id, global_role)
                                    VALUES (:userId, :tenantId, :role)
                                    ON CONFLICT DO NOTHING
                                    """)
                                .bind("userId", request.email())
                                .bind("tenantId", tenantId)
                                .bind("role", request.rol())
                                .fetch()
                                .rowsUpdated()
                                .thenReturn(row);
                        })));
    }

    private Mono<Void> ensureUsersTable(String schema) {
        return databaseClient.sql("CREATE SCHEMA IF NOT EXISTS " + schema)
            .fetch()
            .rowsUpdated()
            .then(databaseClient.sql("""
                CREATE TABLE IF NOT EXISTS %s.users (
                    id BIGSERIAL PRIMARY KEY,
                    username VARCHAR(100) NOT NULL UNIQUE,
                    password VARCHAR(255) NOT NULL,
                    email VARCHAR(255),
                    roles VARCHAR(255) NOT NULL DEFAULT 'USER',
                    enabled BOOLEAN DEFAULT TRUE,
                    nombre VARCHAR(255),
                    activation_token_hash VARCHAR(64),
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
                """.formatted(schema))
            .fetch()
            .rowsUpdated()
            .then());
    }

    public Flux<UserRecord> listUsers(String schema) {
        return databaseClient.sql("""
                SELECT id, username, email, roles, enabled, nombre,
                       TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI:SS') AS created_at
                FROM %s.users
                ORDER BY created_at DESC
                """.formatted(schema))
            .fetch()
            .all()
            .map(row -> new UserRecord(
                ((Number) row.get("id")).longValue(),
                (String) row.get("username"),
                (String) row.get("email"),
                (String) row.get("roles"),
                (Boolean) row.get("enabled"),
                (String) row.get("created_at"),
                (String) row.get("nombre")
            ))
            .onErrorResume(
                e -> {
                    String msg = e.getMessage();
                    if (msg == null) {
                        Throwable cause = e.getCause();
                        msg = cause != null ? cause.getMessage() : null;
                    }
                    if (msg == null) {
                        Throwable cause = e.getCause();
                        while (cause != null) {
                            if (cause.getMessage() != null && cause.getMessage().contains("does not exist")) {
                                return true;
                            }
                            cause = cause.getCause();
                        }
                        return false;
                    }
                    return msg.contains("does not exist");
                },
                e -> Flux.empty()
            );
    }

    public Mono<Void> activate(ActivationRequest request) {
        return activationTokenUtil.validate(request.token())
                .flatMap(claims -> {
                    long userId = Long.parseLong(claims.getSubject());
                    String schema = claims.get("schema", String.class);
                    String type = claims.get("type", String.class);

                    if (schema == null || !"activation".equals(type)) {
                        return Mono.error(new SecurityException("Invalid activation token"));
                    }

                    String encodedPassword = passwordEncoder.encode(request.password());

                    String tokenHash = sha256(request.token());

                    return databaseClient.sql("CREATE SCHEMA IF NOT EXISTS " + schema)
                        .fetch()
                        .rowsUpdated()
                        .then(databaseClient.sql("""
                                UPDATE %s.users
                                SET password = :password, enabled = true,
                                    activation_token_hash = NULL
                                WHERE id = :id AND enabled = false
                                  AND activation_token_hash = :tokenHash
                                """.formatted(schema))
                            .bind("password", encodedPassword)
                            .bind("id", userId)
                            .bind("tokenHash", tokenHash)
                            .fetch()
                            .rowsUpdated()
                            .flatMap(updated -> {
                                if (updated == 0) {
                                    return Mono.error(new SecurityException("User not found or already activated"));
                                }
                                return Mono.empty();
                            }));
                });
    }

    public Mono<Void> updateUser(String schema, long userId, String username, String email, String roles) {
        return databaseClient.sql("""
                UPDATE %s.users
                SET username = :username, email = :email, roles = :roles, nombre = :nombre
                WHERE id = :id
                """.formatted(schema))
                .bind("id", userId)
                .bind("username", username)
                .bind("email", email)
                .bind("roles", roles)
                .bind("nombre", username)
                .fetch()
                .rowsUpdated()
                .flatMap(updated -> {
                    if (updated == 0) {
                        return Mono.error(new RuntimeException("Usuario no encontrado"));
                    }
                    return Mono.empty();
                });
    }

    public Mono<Void> deleteUser(String schema, long userId) {
        return databaseClient.sql("DELETE FROM %s.users WHERE id = :id".formatted(schema))
                .bind("id", userId)
                .fetch()
                .rowsUpdated()
                .flatMap(deleted -> {
                    if (deleted == 0) {
                        return Mono.error(new RuntimeException("Usuario no encontrado"));
                    }
                    return Mono.empty();
                });
    }

    public Mono<Void> deletePendingUser(String schema, long userId) {
        return databaseClient.sql("DELETE FROM %s.users WHERE id = :id AND enabled = false".formatted(schema))
                .bind("id", userId)
                .fetch()
                .rowsUpdated()
                .flatMap(deleted -> {
                    if (deleted == 0) {
                        return Mono.error(new SecurityException("Usuario no encontrado o ya activado"));
                    }
                    return Mono.empty();
                });
    }

    public record InviteResult(long userId, String email, String activationLink) {}

    private static String sha256(String value) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] hash = md.digest(value.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder();
            for (byte b : hash) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new RuntimeException("SHA-256 not available", e);
        }
    }
}

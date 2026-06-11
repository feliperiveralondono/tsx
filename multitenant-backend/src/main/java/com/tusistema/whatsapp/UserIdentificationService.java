package com.tusistema.whatsapp;

import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

@Service
public class UserIdentificationService {

    private final DatabaseClient databaseClient;

    public UserIdentificationService(DatabaseClient databaseClient) {
        this.databaseClient = databaseClient;
    }

    public Mono<UserInfo> identifyOrCreate(String schema, String phoneNumber, String displayName) {
        String cleanPhone = phoneNumber.replaceAll("[^0-9]", "");

        return findByPhone(schema, cleanPhone)
                .switchIfEmpty(createGuest(schema, cleanPhone, displayName));
    }

    private Mono<UserInfo> findByPhone(String schema, String phone) {
        return databaseClient.sql("""
                SELECT u.id, u.username, u.email
                FROM %s.users u
                WHERE u.username = :phone
                LIMIT 1
                """.formatted(schema))
                .bind("phone", phone)
                .fetch()
                .one()
                .map(row -> new UserInfo(
                        ((Number) row.get("id")).longValue(),
                        (String) row.get("username"),
                        (String) row.get("email"),
                        true
                ));
    }

    private Mono<Integer> findGuestRoleId(String schema) {
        return databaseClient.sql("""
                SELECT r.id FROM %s.roles r WHERE r.name = 'GUEST'
                """.formatted(schema))
                .fetch()
                .one()
                .map(row -> ((Number) row.get("id")).intValue());
    }

    private Mono<Void> ensureGuestRole(String schema) {
        return databaseClient.sql("""
                INSERT INTO %s.roles (name, description)
                VALUES ('GUEST', 'WhatsApp guest user')
                ON CONFLICT (name) DO NOTHING
                """.formatted(schema))
                .fetch()
                .rowsUpdated()
                .then();
    }

    private Mono<UserInfo> createGuest(String schema, String phone, String displayName) {
        String username = "wa_" + phone;

        return ensureGuestRole(schema)
                .then(databaseClient.sql("""
                        INSERT INTO %s.users (username, password, email, enabled, created_at)
                        VALUES (:username, '', :email, true, NOW())
                        RETURNING id
                        """.formatted(schema))
                        .bind("username", username)
                        .bind("email", displayName)
                        .fetch()
                        .one())
                .flatMap(row -> {
                    long userId = ((Number) row.get("id")).longValue();
                    return findGuestRoleId(schema)
                            .flatMap(roleId -> databaseClient.sql("""
                                    INSERT INTO %s.user_roles (user_id, role_id)
                                    VALUES (:userId, :roleId)
                                    """.formatted(schema))
                                    .bind("userId", userId)
                                    .bind("roleId", roleId)
                                    .fetch()
                                    .rowsUpdated()
                                    .thenReturn(new UserInfo(userId, username, displayName, false)));
                });
    }

    public record UserInfo(long id, String username, String displayName, boolean existed) {}
}

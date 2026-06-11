package com.tusistema.sla;

import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Map;

@Repository
public class SlaSnapshotRepository {

    private final DatabaseClient databaseClient;

    public SlaSnapshotRepository(DatabaseClient databaseClient) {
        this.databaseClient = databaseClient;
    }

    public Mono<SlaSnapshot> findByTicketId(String schema, long ticketId) {
        return databaseClient.sql("""
                SELECT id, ticket_id, sla_policy_id, deadline,
                       started_at, paused_at, total_paused_minutes, status
                FROM %s.sla_snapshots
                WHERE ticket_id = :ticketId
                ORDER BY id DESC
                LIMIT 1
                """.formatted(schema))
                .bind("ticketId", ticketId)
                .fetch()
                .one()
                .map(this::toSnapshot);
    }

    public Mono<SlaSnapshot> save(String schema, SlaSnapshot snapshot) {
        if (snapshot.id() == null) {
            return insert(schema, snapshot);
        }
        return update(schema, snapshot);
    }

    private Mono<SlaSnapshot> insert(String schema, SlaSnapshot snapshot) {
        return databaseClient.sql("""
                INSERT INTO %s.sla_snapshots
                    (ticket_id, sla_policy_id, deadline, started_at,
                     paused_at, total_paused_minutes, status)
                VALUES (:ticketId, :slaPolicyId, :deadline, :startedAt,
                        :pausedAt, :totalPausedMinutes, :status)
                RETURNING id, ticket_id, sla_policy_id, deadline,
                          started_at, paused_at, total_paused_minutes, status
                """.formatted(schema))
                .bind("ticketId", snapshot.ticketId())
                .bind("slaPolicyId", snapshot.slaPolicyId())
                .bind("deadline", snapshot.deadline().toOffsetDateTime())
                .bind("startedAt", snapshot.startedAt().toOffsetDateTime())
                .bind("pausedAt", snapshot.pausedAt() != null ? snapshot.pausedAt().toOffsetDateTime() : null)
                .bind("totalPausedMinutes", snapshot.totalPausedMinutes())
                .bind("status", snapshot.status().name())
                .fetch()
                .one()
                .map(this::toSnapshot);
    }

    private Mono<SlaSnapshot> update(String schema, SlaSnapshot snapshot) {
        return databaseClient.sql("""
                UPDATE %s.sla_snapshots
                SET deadline = :deadline, paused_at = :pausedAt,
                    total_paused_minutes = :totalPausedMinutes, status = :status
                WHERE id = :id
                RETURNING id, ticket_id, sla_policy_id, deadline,
                          started_at, paused_at, total_paused_minutes, status
                """.formatted(schema))
                .bind("id", snapshot.id())
                .bind("deadline", snapshot.deadline().toOffsetDateTime())
                .bind("pausedAt", snapshot.pausedAt() != null ? snapshot.pausedAt().toOffsetDateTime() : null)
                .bind("totalPausedMinutes", snapshot.totalPausedMinutes())
                .bind("status", snapshot.status().name())
                .fetch()
                .one()
                .map(this::toSnapshot);
    }

    @SuppressWarnings("unchecked")
    private SlaSnapshot toSnapshot(Map<String, Object> row) {
        OffsetDateTime deadline = row.get("deadline") instanceof OffsetDateTime odt ? odt :
                OffsetDateTime.ofInstant(((java.time.ZonedDateTime) row.get("deadline")).toInstant(), ZoneOffset.UTC);
        OffsetDateTime startedAt = row.get("started_at") instanceof OffsetDateTime odt ? odt :
                OffsetDateTime.ofInstant(((java.time.ZonedDateTime) row.get("started_at")).toInstant(), ZoneOffset.UTC);
        OffsetDateTime pausedAt = null;
        if (row.get("paused_at") != null) {
            pausedAt = row.get("paused_at") instanceof OffsetDateTime odt ? odt :
                    OffsetDateTime.ofInstant(((java.time.ZonedDateTime) row.get("paused_at")).toInstant(), ZoneOffset.UTC);
        }

        return new SlaSnapshot(
                ((Number) row.get("id")).longValue(),
                ((Number) row.get("ticket_id")).longValue(),
                row.get("sla_policy_id") != null ? ((Number) row.get("sla_policy_id")).longValue() : 0L,
                deadline.toZonedDateTime(),
                startedAt.toZonedDateTime(),
                pausedAt != null ? pausedAt.toZonedDateTime() : null,
                row.get("total_paused_minutes") != null ? ((Number) row.get("total_paused_minutes")).longValue() : 0L,
                SlaSnapshot.SlaStatus.valueOf((String) row.get("status"))
        );
    }
}

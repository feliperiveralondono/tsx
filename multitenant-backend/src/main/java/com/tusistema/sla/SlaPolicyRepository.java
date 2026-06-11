package com.tusistema.sla;

import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.Map;

@Repository
public class SlaPolicyRepository {

    private final DatabaseClient databaseClient;

    public SlaPolicyRepository(DatabaseClient databaseClient) {
        this.databaseClient = databaseClient;
    }

    public Flux<SlaPolicy> findAll(String schema) {
        return databaseClient.sql("""
                SELECT id, priority, response_time_minutes, resolution_time_minutes
                FROM %s.sla_policies
                ORDER BY CASE priority
                    WHEN 'CRITICAL' THEN 1
                    WHEN 'HIGH' THEN 2
                    WHEN 'MEDIUM' THEN 3
                    WHEN 'LOW' THEN 4
                    ELSE 5
                END
                """.formatted(schema))
                .fetch()
                .all()
                .map(this::toPolicy);
    }

    public Mono<SlaPolicy> save(String schema, SlaPolicy policy) {
        return update(schema, policy)
                .switchIfEmpty(insert(schema, policy))
                .map(row -> toPolicyWithTenant(row, policy.tenantId()));
    }

    private Mono<Map<String, Object>> update(String schema, SlaPolicy policy) {
        String sql = String.format(
                "UPDATE %s.sla_policies SET response_time_minutes = %d, resolution_time_minutes = %d, updated_at = CURRENT_TIMESTAMP WHERE priority = '%s' RETURNING id, priority, response_time_minutes, resolution_time_minutes",
                schema, policy.responseTimeMinutes(), policy.resolutionTimeMinutes(), policy.priority());
        return databaseClient.sql(sql).fetch().one();
    }

    private Mono<Map<String, Object>> insert(String schema, SlaPolicy policy) {
        String sql = String.format(
                "INSERT INTO %s.sla_policies (priority, response_time_minutes, resolution_time_minutes) VALUES ('%s', %d, %d) RETURNING id, priority, response_time_minutes, resolution_time_minutes",
                schema, policy.priority(), policy.responseTimeMinutes(), policy.resolutionTimeMinutes());
        return databaseClient.sql(sql).fetch().one();
    }

    public Mono<Void> insertDefaults(String schema) {
        return databaseClient.sql("""
                INSERT INTO %s.sla_policies (priority, response_time_minutes, resolution_time_minutes)
                SELECT priority, response_time_minutes, resolution_time_minutes
                FROM public.sla_defaults
                ON CONFLICT (priority) DO NOTHING
                """.formatted(schema))
                .fetch()
                .rowsUpdated()
                .then();
    }

    @SuppressWarnings("unchecked")
    private SlaPolicy toPolicy(Map<String, Object> row) {
        return new SlaPolicy(
                ((Number) row.get("id")).longValue(),
                null,
                (String) row.get("priority"),
                ((Number) row.get("response_time_minutes")).intValue(),
                ((Number) row.get("resolution_time_minutes")).intValue()
        );
    }

    private SlaPolicy toPolicyWithTenant(Map<String, Object> row, String tenantId) {
        return new SlaPolicy(
                ((Number) row.get("id")).longValue(),
                tenantId,
                (String) row.get("priority"),
                ((Number) row.get("response_time_minutes")).intValue(),
                ((Number) row.get("resolution_time_minutes")).intValue()
        );
    }
}

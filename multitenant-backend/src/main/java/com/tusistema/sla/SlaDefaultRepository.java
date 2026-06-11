package com.tusistema.sla;

import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.Map;

@Repository
public class SlaDefaultRepository {

    private final DatabaseClient databaseClient;

    public SlaDefaultRepository(DatabaseClient databaseClient) {
        this.databaseClient = databaseClient;
    }

    public Flux<SlaPolicy> findAll() {
        return databaseClient.sql("""
                SELECT id, priority, response_time_minutes, resolution_time_minutes
                FROM public.sla_defaults
                ORDER BY CASE priority
                    WHEN 'CRITICAL' THEN 1
                    WHEN 'HIGH' THEN 2
                    WHEN 'MEDIUM' THEN 3
                    WHEN 'LOW' THEN 4
                    ELSE 5
                END
                """)
                .fetch()
                .all()
                .map(this::toPolicy);
    }

    public Mono<SlaPolicy> upsert(SlaPolicy policy) {
        return databaseClient.sql("""
                INSERT INTO public.sla_defaults (priority, response_time_minutes, resolution_time_minutes)
                VALUES (:priority, :responseTime, :resolutionTime)
                ON CONFLICT (priority) DO UPDATE SET
                    response_time_minutes = :responseTime,
                    resolution_time_minutes = :resolutionTime,
                    updated_at = CURRENT_TIMESTAMP
                RETURNING id, priority, response_time_minutes, resolution_time_minutes
                """)
                .bind("priority", policy.priority())
                .bind("responseTime", policy.responseTimeMinutes())
                .bind("resolutionTime", policy.resolutionTimeMinutes())
                .fetch()
                .one()
                .map(row -> toPolicyWithTenant(row, policy.tenantId()));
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

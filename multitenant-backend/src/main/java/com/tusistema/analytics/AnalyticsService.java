package com.tusistema.analytics;

import com.tusistema.config.TenantContext;
import com.tusistema.service.LegacyTenantService;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.core.publisher.Sinks;

import java.util.List;

@Service
public class AnalyticsService {

    private final DatabaseClient databaseClient;
    private final LegacyTenantService legacyTenantService;
    private final Sinks.Many<KPIEvent> kpiSink = Sinks.many().multicast().directBestEffort();

    public AnalyticsService(DatabaseClient databaseClient,
                            LegacyTenantService legacyTenantService) {
        this.databaseClient = databaseClient;
        this.legacyTenantService = legacyTenantService;
    }

    public Flux<KPIEvent> stream() {
        return kpiSink.asFlux();
    }

    public Mono<AnalyticsDTO> compute(String tenantId, String username, boolean isAdmin,
                                       String startDate, String endDate, String priority,
                                       String assignedTo) {
        return resolveSchema(tenantId).flatMap(schema -> {
            String filter = buildFilter(username, isAdmin, startDate, endDate, priority, assignedTo);

            Mono<Double> mttr = computeMttr(schema, filter);
            Mono<Double> sla = computeSla(schema, filter);
            Mono<Double> csat = computeCsat(schema, filter);
            Mono<Integer> total = countTotal(schema, filter);
            Mono<Integer> open = countByStatus(schema, "OPEN", filter);
            Mono<Integer> resolved = countByStatus(schema, "RESOLVED", filter);
            Mono<List<AnalyticsDTO.BreachedTicket>> breached = findBreached(schema, filter);

            return Mono.zip(mttr, sla, csat, total, open, resolved, breached)
                    .map(tuple -> new AnalyticsDTO(
                            tuple.getT1(), tuple.getT2(), tuple.getT3(),
                            tuple.getT4(), tuple.getT5(), tuple.getT6(), tuple.getT7()
                    ));
        });
    }

    private String buildFilter(String username, boolean isAdmin,
                                String startDate, String endDate, String priority,
                                String assignedTo) {
        StringBuilder sb = new StringBuilder();
        if (!isAdmin) {
            sb.append(" AND assigned_to = '").append(username.replace("'", "''")).append("'");
        } else if (assignedTo != null && !assignedTo.isBlank()) {
            sb.append(" AND assigned_to = '").append(assignedTo.replace("'", "''")).append("'");
        }
        if (startDate != null && !startDate.isBlank()) {
            sb.append(" AND created_at >= '").append(startDate).append(" 00:00:00'");
        }
        if (endDate != null && !endDate.isBlank()) {
            sb.append(" AND created_at <= '").append(endDate).append(" 23:59:59'");
        }
        if (priority != null && !priority.isBlank()) {
            sb.append(" AND priority = '").append(priority).append("'");
        }
        return sb.toString();
    }

    private Mono<String> resolveSchema(String tenantId) {
        return legacyTenantService.findBySlug(tenantId)
                .map(record -> record.schema());
    }

    private Mono<Double> computeMttr(String schema, String filter) {
        String sql = "SELECT COALESCE(AVG(EXTRACT(EPOCH FROM (updated_at - created_at)) / 3600), 0) AS mttr"
                + " FROM " + schema + ".tickets WHERE 1=1" + filter
                + " AND status = 'RESOLVED' AND updated_at IS NOT NULL";
        return databaseClient.sql(sql)
            .fetch()
            .one()
            .map(row -> ((Number) row.get("mttr")).doubleValue());
    }

    private Mono<Double> computeSla(String schema, String filter) {
        String sql = "SELECT COUNT(*) AS total,"
                + " COUNT(*) FILTER (WHERE updated_at <= created_at + INTERVAL '24 hours') AS within_sla"
                + " FROM " + schema + ".tickets WHERE 1=1" + filter
                + " AND status = 'RESOLVED'";
        return databaseClient.sql(sql)
            .fetch()
            .one()
            .map(row -> {
                long total = ((Number) row.get("total")).longValue();
                long within = ((Number) row.get("within_sla")).longValue();
                return total > 0 ? (within * 100.0 / total) : 100.0;
            });
    }

    private Mono<Double> computeCsat(String schema, String filter) {
        String sql = "SELECT COALESCE(AVG(satisfaction_score), 0) AS csat"
                + " FROM " + schema + ".tickets WHERE 1=1" + filter
                + " AND satisfaction_score IS NOT NULL";
        return databaseClient.sql(sql)
            .fetch()
            .one()
            .map(row -> ((Number) row.get("csat")).doubleValue());
    }

    private Mono<Integer> countTotal(String schema, String filter) {
        String sql = "SELECT COUNT(*) AS cnt FROM " + schema + ".tickets WHERE 1=1" + filter;
        return databaseClient.sql(sql)
            .fetch().one()
            .map(row -> ((Number) row.get("cnt")).intValue());
    }

    private Mono<Integer> countByStatus(String schema, String status, String filter) {
        String sql = "SELECT COUNT(*) AS cnt FROM " + schema + ".tickets WHERE 1=1" + filter
                + " AND status = :status";
        return databaseClient.sql(sql)
            .bind("status", status)
            .fetch().one()
            .map(row -> ((Number) row.get("cnt")).intValue());
    }

    private Mono<List<AnalyticsDTO.BreachedTicket>> findBreached(String schema, String filter) {
        String sql = "SELECT id, title, priority, assigned_to,"
                + " TO_CHAR(created_at, 'DD/MM/YYYY HH24:MI') AS created_at,"
                + " TO_CHAR(created_at + INTERVAL '24 hours', 'DD/MM/YYYY HH24:MI') AS sla_deadline,"
                + " EXTRACT(EPOCH FROM (NOW() - created_at)) / 3600 - 24 AS hours_exceeded"
                + " FROM " + schema + ".tickets WHERE 1=1" + filter
                + " AND status != 'RESOLVED' AND created_at < NOW() - INTERVAL '24 hours'"
                + " ORDER BY created_at ASC LIMIT 20";
        return databaseClient.sql(sql)
            .fetch()
            .all()
            .map(row -> new AnalyticsDTO.BreachedTicket(
                    ((Number) row.get("id")).longValue(),
                    (String) row.get("title"),
                    (String) row.get("priority"),
                    (String) row.get("assigned_to"),
                    (String) row.get("created_at"),
                    (String) row.get("sla_deadline"),
                    ((Number) row.get("hours_exceeded")).doubleValue()
            ))
            .collectList();
    }

    public void emitUpdate(KPIEvent event) {
        kpiSink.tryEmitNext(event);
    }
}

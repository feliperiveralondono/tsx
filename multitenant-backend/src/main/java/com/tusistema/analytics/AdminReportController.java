package com.tusistema.analytics;

import com.tusistema.config.TenantContext;
import com.tusistema.service.LegacyTenantService;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/agent/reports")
public class AdminReportController {

    private final DatabaseClient databaseClient;
    private final LegacyTenantService legacyTenantService;

    public AdminReportController(DatabaseClient databaseClient,
                                  LegacyTenantService legacyTenantService) {
        this.databaseClient = databaseClient;
        this.legacyTenantService = legacyTenantService;
    }

    @GetMapping
    public Mono<Map<String, Object>> getReport(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String priority,
            @RequestParam(required = false) String source,
            @RequestParam(required = false) String assignedTo,
            @RequestParam(required = false) Integer ratingMin,
            @RequestParam(required = false) Integer ratingMax,
            @RequestParam(required = false) Double durationMin,
            @RequestParam(required = false) Double durationMax) {

        return TenantContext.getTenantId()
                .flatMap(tenantId -> resolveSchema(tenantId)
                        .flatMap(schema -> {
                            String where = buildWhere(startDate, endDate, status,
                                    priority, source, assignedTo,
                                    ratingMin, ratingMax, durationMin, durationMax);

                            Mono<Map<String, Object>> summary = querySummary(schema, where);
                            Mono<List<Map<String, Object>>> tickets = queryTickets(schema, where);

                            return summary.zipWith(tickets)
                                    .map(tuple -> {
                                        Map<String, Object> result = new HashMap<>();
                                        result.put("summary", tuple.getT1());
                                        result.put("tickets", tuple.getT2());
                                        return result;
                                    });
                        }));
    }

    private Mono<Map<String, Object>> querySummary(String schema, String where) {
        String sql = String.format("""
                SELECT
                    COUNT(*) AS total,
                    COUNT(*) FILTER (WHERE status = 'OPEN') AS open_count,
                    COUNT(*) FILTER (WHERE status = 'IN_PROGRESS') AS in_progress_count,
                    COUNT(*) FILTER (WHERE status = 'RESOLVED') AS resolved_count,
                    COUNT(*) FILTER (WHERE status = 'CLOSED') AS closed_count,
                    COALESCE(AVG(CASE WHEN satisfaction_score IS NOT NULL THEN satisfaction_score END), 0) AS avg_csat,
                    COALESCE(AVG(CASE WHEN status IN ('RESOLVED','CLOSED')
                        THEN EXTRACT(EPOCH FROM (updated_at - created_at)) / 3600 END), 0) AS avg_mttr,
                    CASE WHEN COUNT(*) FILTER (WHERE status IN ('RESOLVED','CLOSED')) > 0
                        THEN ROUND(
                            COUNT(*) FILTER (WHERE status IN ('RESOLVED','CLOSED')
                                AND updated_at <= created_at + INTERVAL '24 hours')
                            * 100.0 / COUNT(*) FILTER (WHERE status IN ('RESOLVED','CLOSED')), 1)
                        ELSE 100.0
                    END AS sla_compliance
                FROM %s.tickets %s
                """, schema, where);

        return databaseClient.sql(sql)
                .fetch()
                .one()
                .map(row -> {
                    Map<String, Object> s = new HashMap<>();
                    s.put("total", toInt(row.get("total")));
                    s.put("open", toInt(row.get("open_count")));
                    s.put("inProgress", toInt(row.get("in_progress_count")));
                    s.put("resolved", toInt(row.get("resolved_count")));
                    s.put("closed", toInt(row.get("closed_count")));
                    s.put("avgCsat", roundDouble(toDouble(row.get("avg_csat")), 1));
                    s.put("avgMttrHours", roundDouble(toDouble(row.get("avg_mttr")), 1));
                    s.put("slaCompliancePercent", roundDouble(toDouble(row.get("sla_compliance")), 1));
                    return s;
                });
    }

    private Mono<List<Map<String, Object>>> queryTickets(String schema, String where) {
        String sql = String.format("""
                SELECT
                    id, title, status, priority, source, type,
                    assigned_to, created_by,
                    TO_CHAR(created_at, 'DD/MM/YYYY HH24:MI') AS created_at,
                    TO_CHAR(updated_at, 'DD/MM/YYYY HH24:MI') AS updated_at,
                    sla_priority, sla_deadline,
                    satisfaction_score AS csat_score,
                    ROUND(EXTRACT(EPOCH FROM (COALESCE(updated_at, NOW()) - created_at)) / 3600, 1) AS duration_hours
                FROM %s.tickets %s
                ORDER BY created_at DESC
                LIMIT 1000
                """, schema, where);

        return databaseClient.sql(sql)
                .fetch()
                .all()
                .map(row -> {
                    Map<String, Object> t = new HashMap<>();
                    t.put("id", toLong(row.get("id")));
                    t.put("title", row.get("title"));
                    t.put("status", row.get("status"));
                    t.put("priority", row.get("priority"));
                    t.put("source", row.get("source"));
                    t.put("type", row.get("type"));
                    t.put("assignedTo", row.get("assigned_to"));
                    t.put("createdBy", row.get("created_by"));
                    t.put("createdAt", row.get("created_at"));
                    t.put("updatedAt", row.get("updated_at"));
                    t.put("slaPriority", row.get("sla_priority"));
                    t.put("slaDeadline", row.get("sla_deadline"));
                    Object csat = row.get("csat_score");
                    t.put("csatScore", csat != null ? toInt(csat) : null);
                    t.put("durationHours", toDouble(row.get("duration_hours")));
                    return t;
                })
                .collectList();
    }

    private String buildWhere(String startDate, String endDate,
                               String status, String priority, String source,
                               String assignedTo, Integer ratingMin, Integer ratingMax,
                               Double durationMin, Double durationMax) {
        List<String> clauses = new ArrayList<>();

        if (notBlank(startDate)) {
            clauses.add("created_at >= '" + startDate + " 00:00:00'");
        }
        if (notBlank(endDate)) {
            clauses.add("created_at <= '" + endDate + " 23:59:59'");
        }
        if (notBlank(status)) {
            clauses.add("status IN (" + quoteList(status) + ")");
        }
        if (notBlank(priority)) {
            clauses.add("priority IN (" + quoteList(priority) + ")");
        }
        if (notBlank(source)) {
            clauses.add("source IN (" + quoteList(source) + ")");
        }
        if (notBlank(assignedTo)) {
            clauses.add("assigned_to = '" + assignedTo.replace("'", "''") + "'");
        }
        if (ratingMin != null) {
            clauses.add("satisfaction_score >= " + ratingMin);
        }
        if (ratingMax != null) {
            clauses.add("satisfaction_score <= " + ratingMax);
        }
        if (durationMin != null) {
            clauses.add("EXTRACT(EPOCH FROM (COALESCE(updated_at, NOW()) - created_at)) / 3600 >= " + durationMin);
        }
        if (durationMax != null) {
            clauses.add("EXTRACT(EPOCH FROM (COALESCE(updated_at, NOW()) - created_at)) / 3600 <= " + durationMax);
        }

        return clauses.isEmpty() ? "" : " WHERE " + String.join(" AND ", clauses);
    }

    private String quoteList(String csv) {
        return Arrays.stream(csv.split(","))
                .map(s -> "'" + s.trim().replace("'", "''") + "'")
                .collect(Collectors.joining(", "));
    }

    private boolean notBlank(String s) {
        return s != null && !s.isBlank();
    }

    private int toInt(Object v) {
        return v instanceof Number n ? n.intValue() : 0;
    }

    private long toLong(Object v) {
        return v instanceof Number n ? n.longValue() : 0L;
    }

    private double toDouble(Object v) {
        return v instanceof Number n ? n.doubleValue() : 0.0;
    }

    private double roundDouble(double v, int places) {
        double scale = Math.pow(10, places);
        return Math.round(v * scale) / scale;
    }

    private Mono<String> resolveSchema(String tenantId) {
        return legacyTenantService.findBySlug(tenantId)
                .map(record -> record.schema());
    }
}

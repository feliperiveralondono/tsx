package com.tusistema.escalation;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class EscalationService {

    private static final Logger log = LoggerFactory.getLogger(EscalationService.class);

    private final DatabaseClient databaseClient;
    private final EscalationAuditRepository auditRepository;
    private final EscalationWebSocketHandler webSocketHandler;

    private static final Map<String, List<EscalationRule>> defaultRules = Map.of(
            "demo", List.of(
                    new EscalationRule(null, "demo", "CRITICAL", 50, "NOTIFY_AGENT", "AGENT"),
                    new EscalationRule(null, "demo", "CRITICAL", 80, "NOTIFY_LEADER", "LEADER"),
                    new EscalationRule(null, "demo", "CRITICAL", 100, "REASSIGN_SUPERVISOR", "SUPERVISOR"),
                    new EscalationRule(null, "demo", "HIGH", 80, "NOTIFY_AGENT", "AGENT"),
                    new EscalationRule(null, "demo", "HIGH", 100, "REASSIGN_SUPERVISOR", "SUPERVISOR"),
                    new EscalationRule(null, "demo", "MEDIUM", 100, "NOTIFY_LEADER", "LEADER")
            )
    );

    private static final Map<String, Long> ESTIMATED_SLA_MINUTES = Map.of(
            "CRITICAL", 240L,
            "HIGH", 480L,
            "MEDIUM", 1440L,
            "LOW", 2880L
    );

    public EscalationService(DatabaseClient databaseClient,
                              EscalationAuditRepository auditRepository,
                              EscalationWebSocketHandler webSocketHandler) {
        this.databaseClient = databaseClient;
        this.auditRepository = auditRepository;
        this.webSocketHandler = webSocketHandler;
    }

    public Mono<Void> evaluateAllTenants() {
        return Flux.fromIterable(defaultRules.keySet())
                .flatMap(this::evaluate)
                .then();
    }

    private Mono<Void> evaluate(String tenantId) {
        String schema = "tenant_" + tenantId;
        String query = """
                SELECT t.id, t.priority, t.assigned_to, t.created_at,
                       s.id AS snap_id, s.deadline AS snap_deadline,
                       s.started_at AS snap_started, s.total_paused_minutes AS snap_paused,
                       s.status AS snap_status
                FROM %s.tickets t
                LEFT JOIN %s.sla_snapshots s ON s.ticket_id = t.id
                WHERE t.status = 'OPEN'
                """.formatted(schema, schema);

        return databaseClient.sql(query)
                .fetch()
                .all()
                .collectList()
                .flatMapMany(rows -> {
                    if (rows.isEmpty()) return Flux.empty();

                    Set<Long> ticketIds = rows.stream()
                            .map(r -> ((Number) r.get("id")).longValue())
                            .collect(Collectors.toSet());

                    return fetchAlreadyEscalatedThresholds(schema, ticketIds)
                            .flatMapMany(escalatedMap ->
                                    Flux.fromIterable(rows)
                                            .flatMap(row -> {
                                                long ticketId = ((Number) row.get("id")).longValue();
                                                String priority = (String) row.get("priority");
                                                String assignedTo = (String) row.get("assigned_to");

                                                double percentConsumed = calculatePercentConsumed(row, priority);
                                                Set<Integer> alreadyDone = escalatedMap.getOrDefault(ticketId, Set.of());

                                                List<EscalationRule> rules = defaultRules.getOrDefault(tenantId, List.of());
                                                return Flux.fromIterable(rules)
                                                        .filter(rule -> rule.priority().equals(priority))
                                                        .filter(rule -> !alreadyDone.contains(rule.thresholdPercent()))
                                                        .filter(rule -> percentConsumed >= rule.thresholdPercent())
                                                        .flatMap(rule -> execute(tenantId, ticketId, schema, assignedTo, rule));
                                            })
                            );
                })
                .then();
    }

    private double calculatePercentConsumed(Map<String, Object> row, String priority) {
        Number snapId = (Number) row.get("snap_id");
        if (snapId != null) {
            OffsetDateTime started = toOffsetDateTime(row.get("snap_started"));
            OffsetDateTime deadline = toOffsetDateTime(row.get("snap_deadline"));
            long paused = row.get("snap_paused") != null ? ((Number) row.get("snap_paused")).longValue() : 0L;

            Duration total = Duration.between(started, deadline);
            if (total.isZero() || total.isNegative()) return 0;

            Duration elapsed = Duration.between(started, OffsetDateTime.now()).minusMinutes(paused);
            return Math.min(100.0, (double) elapsed.toMinutes() / total.toMinutes() * 100.0);
        }

        OffsetDateTime createdAt = toOffsetDateTime(row.get("created_at"));
        Duration elapsed = Duration.between(createdAt, OffsetDateTime.now());
        long estimated = ESTIMATED_SLA_MINUTES.getOrDefault(priority, 1440L);
        if (estimated <= 0) return 0;

        return Math.min(100.0, (double) elapsed.toMinutes() / estimated * 100.0);
    }

    private Mono<Map<Long, Set<Integer>>> fetchAlreadyEscalatedThresholds(String schema, Set<Long> ticketIds) {
        if (ticketIds.isEmpty()) return Mono.just(Map.of());

        String ids = ticketIds.stream().map(String::valueOf).collect(Collectors.joining(","));
        return databaseClient.sql("""
                SELECT ticket_id, threshold_percent
                FROM %s.escalation_logs
                WHERE ticket_id IN (%s)
                """.formatted(schema, ids))
                .fetch()
                .all()
                .collectMultimap(
                        r -> ((Number) r.get("ticket_id")).longValue(),
                        r -> ((Number) r.get("threshold_percent")).intValue()
                )
                .map(map -> map.entrySet().stream()
                        .collect(Collectors.toMap(Map.Entry::getKey, e -> Set.copyOf(e.getValue()))));
    }

    private Mono<Void> execute(String tenantId, long ticketId, String schema,
                                String assignedTo, EscalationRule rule) {
        log.info("Escalation triggered: ticket={}, tenant={}, threshold={}%, action={}, target={}",
                ticketId, tenantId, rule.thresholdPercent(), rule.action(), rule.targetRole());

        return performAction(schema, ticketId, rule)
                .then(auditRepository.save(
                        EscalationAuditLog.create(ticketId, tenantId, rule, assignedTo)))
                .then(Mono.fromRunnable(() ->
                        webSocketHandler.emit(
                                new EscalationEvent(ticketId, tenantId, rule.action(), rule.targetRole()))
                ))
                .then();
    }

    private Mono<Void> performAction(String schema, long ticketId, EscalationRule rule) {
        return switch (rule.action()) {
            case "REASSIGN_SUPERVISOR" -> databaseClient.sql("""
                    UPDATE %s.tickets SET assigned_to = 'supervisor', status = 'URGENT'
                    WHERE id = :id
                    """.formatted(schema))
                    .bind("id", ticketId)
                    .fetch()
                    .rowsUpdated()
                    .then();
            default -> databaseClient.sql("""
                    INSERT INTO %s.escalation_logs (ticket_id, action, target_role, threshold_percent, created_at)
                    VALUES (:ticketId, :action, :target, :threshold, NOW())
                    """.formatted(schema))
                    .bind("ticketId", ticketId)
                    .bind("action", rule.action())
                    .bind("target", rule.targetRole())
                    .bind("threshold", rule.thresholdPercent())
                    .fetch()
                    .rowsUpdated()
                    .then();
        };
    }

    public List<EscalationRule> getDefaultRules(String tenantId) {
        return defaultRules.getOrDefault(tenantId, List.of());
    }

    private static OffsetDateTime toOffsetDateTime(Object value) {
        if (value == null) return OffsetDateTime.now();
        if (value instanceof OffsetDateTime odt) return odt;
        if (value instanceof java.time.ZonedDateTime zdt) return zdt.toOffsetDateTime();
        if (value instanceof java.time.LocalDateTime ldt) return ldt.atOffset(java.time.ZoneOffset.UTC);
        return OffsetDateTime.now();
    }
}

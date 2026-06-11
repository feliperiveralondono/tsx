package com.tusistema.integration;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Mono;



@Component
public class TicketIntegrationHandler {

    private static final Logger log = LoggerFactory.getLogger(TicketIntegrationHandler.class);
    private static final String TAG_PRE_APPROVED = "PRE_APPROVED";
    private static final String TAG_PENDIENTE_VALIDACION = "PENDIENTE_VALIDACION_MANUAL";
    private static final String TICKET_TYPE_VACACIONES = "VACACIONES";

    private final DatabaseClient databaseClient;
    private final ThurniPayrollClient payrollClient;
    private final TicketService ticketService;

    public TicketIntegrationHandler(DatabaseClient databaseClient,
                                     ThurniPayrollClient payrollClient,
                                     TicketService ticketService) {
        this.databaseClient = databaseClient;
        this.payrollClient = payrollClient;
        this.ticketService = ticketService;
    }

    public Mono<Void> processPendingVacacionesTickets(String tenantId) {
        String schema = "tenant_" + tenantId;
        return findUnprocessedVacacionesTickets(schema);
    }

    public Mono<Void> processTicket(String tenantId, String schema,
                                     long ticketId, long userId, String title) {
        log.info("Processing VACACIONES ticket #{} for user={} (tenant={})",
                ticketId, userId, tenantId);

        return ticketService.hasTag(schema, ticketId, TAG_PRE_APPROVED)
                .flatMap(alreadyApproved -> {
                    if (alreadyApproved) {
                        return Mono.empty();
                    }
                    return payrollClient.validateVacationDays(tenantId, userId, 1)
                            .flatMap(result -> handleValidationResult(
                                    tenantId, schema, ticketId, result))
                            .onErrorResume(ex -> handleValidationError(
                                    tenantId, schema, ticketId, title, ex));
                });
    }

    private Mono<Void> handleValidationResult(String tenantId, String schema,
                                               long ticketId, ExternalValidationResult result) {
        if (result.approved()) {
            return ticketService.addTag(schema, ticketId, TAG_PRE_APPROVED)
                    .then(ticketService.addInternalNote(schema, ticketId,
                            "Validación externa exitosa: " + result.message()
                                    + " (días disponibles: " + result.availableDays()
                                    + ", solicitados: " + result.requestedDays()
                                    + ", empleado: " + result.employeeName() + ")",
                            "Thurni-Payroll", true))
                    .doOnSuccess(v -> log.info("Ticket #{} PRE-APPROVED via Thurni", ticketId));
        }

        return ticketService.addInternalNote(schema, ticketId,
                "Validación externa denegada: " + result.message(),
                "Thurni-Payroll", true)
                .doOnSuccess(v -> log.warn("Ticket #{} validation denied: {}", ticketId, result.message()));
    }

    private Mono<Void> handleValidationError(String tenantId, String schema,
                                              long ticketId, String title, Throwable ex) {
        log.error("Validation failed for ticket #{} (tenant={}): {}",
                ticketId, tenantId, ex.getMessage());

        return ticketService.addTag(schema, ticketId, TAG_PENDIENTE_VALIDACION)
                .then(ticketService.addInternalNote(schema, ticketId,
                        "Validación externa falló - Pendiente de Validación Manual. Error: "
                                + ex.getMessage(),
                        "Thurni-Payroll", true))
                .doOnSuccess(v -> log.info("Ticket #{} marked for manual validation", ticketId));
    }

    private Mono<Void> findUnprocessedVacacionesTickets(String schema) {
        return databaseClient.sql("""
                SELECT t.id, t.title, t.user_id
                FROM %s.tickets t
                WHERE t.type = '%s'
                  AND t.status != 'CLOSED'
                  AND NOT EXISTS (
                    SELECT 1 FROM %s.ticket_tags tt
                    WHERE tt.ticket_id = t.id
                      AND tt.tag IN ('%s', '%s')
                  )
                LIMIT 20
                """.formatted(schema, TICKET_TYPE_VACACIONES,
                        schema, TAG_PRE_APPROVED, TAG_PENDIENTE_VALIDACION))
                .fetch()
                .all()
                .flatMap(row -> {
                    long ticketId = ((Number) row.get("id")).longValue();
                    long userId = row.get("user_id") != null
                            ? ((Number) row.get("user_id")).longValue()
                            : 0L;
                    String title = (String) row.get("title");
                    return processTicket(
                            extractTenantId(schema), schema, ticketId, userId, title);
                })
                .then();
    }

    private String extractTenantId(String schema) {
        return schema.startsWith("tenant_") ? schema.substring(7) : schema;
    }

    public Mono<Void> processSingleTicket(String tenantId, long ticketId) {
        String schema = "tenant_" + tenantId;
        return databaseClient.sql("""
                SELECT t.id, t.title, t.user_id, t.type
                FROM %s.tickets t
                WHERE t.id = :id
                """.formatted(schema))
                .bind("id", ticketId)
                .fetch()
                .one()
                .flatMap(row -> {
                    String type = (String) row.get("type");
                    if (!TICKET_TYPE_VACACIONES.equals(type)) {
                        log.warn("Ticket #{} is not VACACIONES (type={})", ticketId, type);
                        return Mono.empty();
                    }
                    long userId = row.get("user_id") != null
                            ? ((Number) row.get("user_id")).longValue()
                            : 0L;
                    String title = (String) row.get("title");
                    return processTicket(tenantId, schema, ticketId, userId, title);
                });
    }
}

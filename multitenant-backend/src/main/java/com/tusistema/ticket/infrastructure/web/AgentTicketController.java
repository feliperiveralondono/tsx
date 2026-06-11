package com.tusistema.ticket.infrastructure.web;

import com.tusistema.config.TenantContext;
import com.tusistema.service.LegacyTenantService;
import com.tusistema.sla.SlaPauseService;
import com.tusistema.ticket.domain.TicketResponse;
import com.tusistema.ticket.infrastructure.persistence.TicketResponseRepository;
import com.tusistema.user.NotificationService;
import jakarta.validation.constraints.NotBlank;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.security.Principal;
import java.util.Map;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/agent/tickets")
public class AgentTicketController {

    private static final Logger log = LoggerFactory.getLogger(AgentTicketController.class);

    private final DatabaseClient databaseClient;
    private final LegacyTenantService legacyTenantService;
    private final TicketResponseRepository responseRepository;
    private final SlaPauseService slaPauseService;
    private final NotificationService notificationService;

    public AgentTicketController(DatabaseClient databaseClient,
                                  LegacyTenantService legacyTenantService,
                                  TicketResponseRepository responseRepository,
                                  SlaPauseService slaPauseService,
                                  NotificationService notificationService) {
        this.databaseClient = databaseClient;
        this.legacyTenantService = legacyTenantService;
        this.responseRepository = responseRepository;
        this.slaPauseService = slaPauseService;
        this.notificationService = notificationService;
    }

    @GetMapping
    public Flux<Map<String, Object>> listAll(Mono<Principal> principal) {
        return TenantContext.getTenantId()
                .flatMapMany(tenantId -> resolveSchema(tenantId)
                        .flatMapMany(schema -> databaseClient.sql(String.format(
                                "SELECT id, title, description, status, priority, source, "
                                        + "created_by, assigned_to, created_at, updated_at, "
                                        + "sla_priority, sla_response_time_minutes, sla_resolution_time_minutes, sla_deadline "
                                        + "FROM %s.tickets ORDER BY sla_deadline ASC NULLS LAST, created_at DESC",
                                schema))
                                .fetch().all()));
    }

    @GetMapping("/{id}")
    public Mono<Map<String, Object>> getTicket(@PathVariable long id) {
        return TenantContext.getTenantId()
                .flatMap(tenantId -> resolveSchema(tenantId)
                        .flatMap(schema -> databaseClient.sql(String.format(
                                "SELECT id, title, description, status, priority, source, "
                                        + "created_by, assigned_to, created_at, updated_at, "
                                        + "sla_priority, sla_response_time_minutes, sla_resolution_time_minutes, sla_deadline "
                                        + "FROM %s.tickets WHERE id = %d",
                                schema, id))
                                .fetch().one()));
    }

    @GetMapping("/{id}/responses")
    public Flux<TicketResponse> getResponses(@PathVariable long id) {
        return TenantContext.getTenantId()
                .flatMapMany(tenantId -> responseRepository.findByTicketId(tenantId, id));
    }

    @PostMapping("/{id}/responses")
    public Mono<TicketResponse> addResponse(@PathVariable long id,
                                              @RequestBody AddResponseRequest request,
                                              Mono<Principal> principal) {
        return TenantContext.getTenantId()
                .flatMap(tenantId -> principal
                        .flatMap(p -> responseRepository.save(
                                tenantId, id, request.content(), p.getName(), "AGENT")));
    }

    @PostMapping("/{id}/request-info")
    public Mono<ResponseEntity<Map<String, Object>>> requestInfo(@PathVariable long id,
                                                                   @RequestBody AddResponseRequest request,
                                                                   Mono<Principal> principal) {
        return TenantContext.getTenantId()
                .flatMap(tenantId -> resolveSchema(tenantId)
                        .flatMap(schema -> principal
                                .flatMap(p -> doRequestInfo(tenantId, schema, id, request.content(), p))));
    }

    private Mono<ResponseEntity<Map<String, Object>>> doRequestInfo(
            String tenantId, String schema, long id, String content, Principal p) {
        return responseRepository.save(tenantId, id, content, p.getName(), "AGENT")
                .flatMap(saved -> databaseClient.sql(String.format(
                        "UPDATE %s.tickets SET status = 'PENDING_INFO', updated_at = NOW() WHERE id = %d",
                        schema, id))
                        .fetch()
                        .rowsUpdated()
                        .then(slaPauseService.pauseSla(tenantId, id))
                        .then(reassignToCreator(schema, id))
                        .thenReturn(saved))
                .map(saved -> {
                    Map<String, Object> result = new java.util.HashMap<>();
                    result.put("response", saved);
                    result.put("status", "PENDING_INFO");
                    result.put("sla_paused", true);
                    return ResponseEntity.ok(result);
                });
    }

    private Mono<Void> reassignToCreator(String schema, long id) {
        return databaseClient.sql(String.format(
                "SELECT created_by FROM %s.tickets WHERE id = %d", schema, id))
                .fetch()
                .one()
                .flatMap(row -> {
                    String createdBy = (String) row.get("created_by");
                    if (createdBy != null && !createdBy.isBlank()) {
                        return databaseClient.sql(String.format(
                                "UPDATE %s.tickets SET assigned_to = '%s', updated_at = NOW() WHERE id = %d",
                                schema, createdBy.replace("'", "''"), id))
                                .fetch()
                                .rowsUpdated()
                                .then();
                    }
                    return Mono.empty();
                });
    }

    @PatchMapping("/{id}/status")
    public Mono<ResponseEntity<Void>> updateStatus(@PathVariable long id,
                                                       @Valid @RequestBody UpdateStatusRequest request) {
        return TenantContext.getTenantId()
                .flatMap(tenantId -> resolveSchema(tenantId)
                        .flatMap(schema -> {
                            Mono<ResponseEntity<Void>> update = databaseClient.sql(String.format(
                                    "UPDATE %s.tickets SET status = '%s', updated_at = NOW() WHERE id = %d",
                                    schema, request.status().replace("'", "''"), id))
                                    .fetch()
                                    .rowsUpdated()
                                    .thenReturn(ResponseEntity.ok().<Void>build())
                                    .onErrorReturn(ResponseEntity.badRequest().build());
                            if ("RESOLVED".equals(request.status())) {
                                return update.then(sendResolvedNotification(schema, tenantId, id))
                                        .thenReturn(ResponseEntity.ok().<Void>build())
                                        .onErrorReturn(ResponseEntity.ok().<Void>build());
                            }
                        return update;
                    }));
    }

    @PatchMapping("/{id}/assign")
    public Mono<ResponseEntity<Void>> assignTicket(@PathVariable long id,
                                                      @Valid @RequestBody AssignRequest request) {
        return TenantContext.getTenantId()
                .flatMap(tenantId -> resolveSchema(tenantId)
                        .flatMap(schema -> {
                            String assignedTo = request.assignedTo() != null && !request.assignedTo().isBlank()
                                    ? "'" + request.assignedTo().replace("'", "''") + "'" : "NULL";
                            return databaseClient.sql(String.format(
                                    "UPDATE %s.tickets SET assigned_to = %s, updated_at = NOW() WHERE id = %d",
                                    schema, assignedTo, id))
                                    .fetch()
                                    .rowsUpdated()
                                    .then(sendAssignNotification(schema, tenantId, id, request.assignedTo()))
                                    .thenReturn(ResponseEntity.ok().<Void>build())
                                    .onErrorReturn(ResponseEntity.badRequest().build());
                        }));
    }

    @GetMapping("/agents")
    public Flux<Map<String, Object>> listAgents() {
        return TenantContext.getTenantId()
                .flatMapMany(tenantId -> resolveSchema(tenantId)
                        .flatMapMany(schema -> databaseClient.sql(String.format(
                                "SELECT username, email, COALESCE(nombre, username) AS nombre FROM %s.users WHERE roles LIKE '%%AGENTE%%' AND enabled = true ORDER BY username",
                                schema))
                                .fetch().all()));
    }

    @GetMapping("/assign-unassigned")
    public Mono<ResponseEntity<Map<String, Object>>> assignUnassigned() {
        return TenantContext.getTenantId()
                .flatMap(tenantId -> resolveSchema(tenantId)
                        .flatMap(schema -> {
                            String countSql = String.format(
                                    "SELECT COUNT(*) AS cnt FROM %s.tickets WHERE assigned_to IS NULL OR assigned_to = ''",
                                    schema);
                            return databaseClient.sql(countSql)
                                    .fetch().one()
                                    .flatMap(row -> {
                                        long count = ((Number) row.get("cnt")).longValue();
                                        if (count == 0) {
                                            Map<String, Object> result = new java.util.HashMap<>();
                                            result.put("assigned", 0);
                                            result.put("message", "No hay tickets sin asignar");
                                            return Mono.just(ResponseEntity.ok(result));
                                        }
                                        return assignUnassignedTickets(schema, count);
                                    });
                        }));
    }

    private Mono<ResponseEntity<Map<String, Object>>> assignUnassignedTickets(String schema, long total) {
        return databaseClient.sql(String.format(
                "SELECT username FROM %s.users WHERE roles LIKE '%%AGENTE%%' AND enabled = true ORDER BY username",
                schema))
                .fetch().all()
                .map(row -> (String) row.get("username"))
                .collectList()
                .flatMap(agents -> {
                    if (agents.isEmpty()) {
                        Map<String, Object> result = new java.util.HashMap<>();
                        result.put("assigned", 0);
                        result.put("message", "No hay agentes activos disponibles");
                        return Mono.just(ResponseEntity.ok(result));
                    }
                    return databaseClient.sql(String.format(
                            "SELECT id, assigned_to FROM %s.tickets WHERE assigned_to IS NULL OR assigned_to = '' ORDER BY id",
                            schema))
                            .fetch().all()
                            .flatMap(ticket -> {
                                long ticketId = ((Number) ticket.get("id")).longValue();
                                return selectBestTicketAgent(schema, agents, ticketId)
                                        .flatMap(agent -> databaseClient.sql(String.format(
                                                "UPDATE %s.tickets SET assigned_to = '%s', updated_at = NOW() WHERE id = %d",
                                                schema, agent.replace("'", "''"), ticketId))
                                                .fetch().rowsUpdated()
                                                .map(rows -> agent));
                            })
                            .collectList()
                            .map(assignedList -> {
                                Map<String, Object> result = new java.util.HashMap<>();
                                result.put("assigned", assignedList.size());
                                result.put("total", total);
                                result.put("agents", assignedList);
                                return ResponseEntity.ok(result);
                            });
                })
                .onErrorResume(e -> {
                    Map<String, Object> result = new java.util.HashMap<>();
                    result.put("assigned", 0);
                    result.put("error", e.getMessage());
                    return Mono.just(ResponseEntity.ok(result));
                });
    }

    private Mono<String> selectBestTicketAgent(String schema, java.util.List<String> agents, long excludeTicketId) {
        return databaseClient.sql(String.format(
                "SELECT assigned_to, COUNT(*) AS cnt FROM %s.tickets WHERE assigned_to IS NOT NULL AND assigned_to != '' AND id != %d GROUP BY assigned_to",
                schema, excludeTicketId))
                .fetch().all()
                .collect(java.util.stream.Collectors.toMap(
                    row -> (String) row.get("assigned_to"),
                    row -> ((Number) row.get("cnt")).longValue()
                ))
                .map(counts -> {
                    long min = agents.stream()
                            .mapToLong(a -> counts.getOrDefault(a, 0L))
                            .min().orElse(0);
                    java.util.List<String> candidates = agents.stream()
                            .filter(a -> counts.getOrDefault(a, 0L) == min)
                            .toList();
                    return candidates.get(java.util.concurrent.ThreadLocalRandom.current().nextInt(candidates.size()));
                });
    }

    public record UpdateStatusRequest(
        @NotBlank String status
    ) {}

    public record AssignRequest(
        String assignedTo
    ) {}

    private Mono<String> resolveSchema(String tenantId) {
        return legacyTenantService.findBySlug(tenantId)
                .map(record -> record.schema());
    }

    private Mono<Void> sendAssignNotification(String schema, String tenantId, long ticketId, String assignedTo) {
        if (assignedTo == null || assignedTo.isBlank()) {
            return Mono.empty();
        }
        return databaseClient.sql(
                "SELECT title, created_by FROM \"" + schema + "\".tickets WHERE id = :id")
                .bind("id", ticketId)
                .fetch()
                .one()
                .flatMap(ticket -> {
                    String ticketTitle = (String) ticket.get("title");
                    return databaseClient.sql(
                            "SELECT username, COALESCE(nombre, username) AS display_name FROM \"" + schema + "\".users WHERE username = :username")
                            .bind("username", assignedTo)
                            .fetch()
                            .one()
                            .flatMap(agent -> {
                                String email = (String) agent.get("username");
                                String displayName = (String) agent.get("display_name");
                                return notificationService.sendTicketAssignedEmail(
                                        email, displayName, tenantId, ticketTitle, String.valueOf(ticketId), displayName);
                            })
                            .onErrorResume(e -> {
                                log.warn("Failed to send assign notification: {}", e.getMessage());
                                return Mono.empty();
                            });
                })
                .onErrorResume(e -> {
                    log.warn("Failed to load ticket for assign notification: {}", e.getMessage());
                    return Mono.empty();
                });
    }

    private Mono<Void> sendResolvedNotification(String schema, String tenantId, long ticketId) {
        return databaseClient.sql(
                "SELECT title, created_by FROM \"" + schema + "\".tickets WHERE id = :id")
                .bind("id", ticketId)
                .fetch()
                .one()
                .flatMap(ticket -> {
                    String ticketTitle = (String) ticket.get("title");
                    String createdBy = (String) ticket.get("created_by");
                    if (createdBy == null || createdBy.isBlank()) {
                        return Mono.empty();
                    }
                    return databaseClient.sql(
                            "SELECT username, COALESCE(nombre, username) AS display_name FROM \"" + schema + "\".users WHERE username = :username")
                            .bind("username", createdBy)
                            .fetch()
                            .one()
                            .flatMap(creator -> {
                                String email = (String) creator.get("username");
                                String displayName = (String) creator.get("display_name");
                                return notificationService.sendTicketResolvedEmail(
                                        email, displayName, tenantId, ticketTitle, String.valueOf(ticketId));
                            })
                            .onErrorResume(e -> {
                                log.warn("Failed to send resolved notification: {}", e.getMessage());
                                return Mono.empty();
                            });
                })
                .onErrorResume(e -> {
                    log.warn("Failed to load ticket for resolved notification: {}", e.getMessage());
                    return Mono.empty();
                });
    }

    public record AddResponseRequest(
        @NotBlank String content
    ) {}
}

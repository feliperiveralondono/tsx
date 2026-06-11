package com.tusistema.ticket.infrastructure.web;

import com.tusistema.config.TenantContext;
import com.tusistema.service.LegacyTenantService;
import com.tusistema.sla.SlaPauseService;
import com.tusistema.ticket.domain.TicketResponse;
import com.tusistema.ticket.infrastructure.persistence.TicketAttachmentRepository;
import com.tusistema.ticket.infrastructure.persistence.TicketResponseRepository;
import com.tusistema.ticket.infrastructure.TicketAttachmentStorageService;
import com.tusistema.ticket.domain.TicketAttachment;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.codec.multipart.FilePart;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import java.security.Principal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/user/tickets")
public class UserTicketController {

    private static final Logger log = LoggerFactory.getLogger(UserTicketController.class);

    private final DatabaseClient databaseClient;
    private final LegacyTenantService legacyTenantService;
    private final TicketResponseRepository responseRepository;
    private final TicketAttachmentRepository attachmentRepository;
    private final TicketAttachmentStorageService storageService;
    private final SlaPauseService slaPauseService;

    public UserTicketController(DatabaseClient databaseClient,
                                 LegacyTenantService legacyTenantService,
                                 TicketResponseRepository responseRepository,
                                 TicketAttachmentRepository attachmentRepository,
                                 TicketAttachmentStorageService storageService,
                                 SlaPauseService slaPauseService) {
        this.databaseClient = databaseClient;
        this.legacyTenantService = legacyTenantService;
        this.responseRepository = responseRepository;
        this.attachmentRepository = attachmentRepository;
        this.storageService = storageService;
        this.slaPauseService = slaPauseService;
    }

    @GetMapping
    public Flux<Map<String, Object>> listMyTickets(Mono<Principal> principal) {
        return TenantContext.getTenantId()
                .flatMapMany(tenantId -> resolveSchema(tenantId)
                        .flatMapMany(schema -> principal
                                .flatMapMany(p -> databaseClient.sql(String.format(
                                        "SELECT id, title, description, status, priority, source, "
                                                + "created_by, assigned_to, created_at, updated_at, "
                                                + "sla_priority, sla_response_time_minutes, sla_resolution_time_minutes, sla_deadline "
                                                + "FROM %s.tickets WHERE created_by LIKE '%%%s%%' "
                                                + "ORDER BY created_at DESC",
                                        schema, p.getName().replace("'", "''")))
                                        .fetch().all())));
    }

    @GetMapping("/{id}")
    public Mono<Map<String, Object>> getTicket(@PathVariable long id,
                                                 Mono<Principal> principal) {
        return TenantContext.getTenantId()
                .flatMap(tenantId -> resolveSchema(tenantId)
                        .flatMap(schema -> principal
                                .flatMap(p -> databaseClient.sql(String.format(
                                        "SELECT id, title, description, status, priority, source, "
                                                + "created_by, assigned_to, created_at, updated_at, "
                                                + "sla_priority, sla_response_time_minutes, sla_resolution_time_minutes, sla_deadline "
                                                + "FROM %s.tickets WHERE id = %d AND created_by LIKE '%%%s%%'",
                                        schema, id, p.getName().replace("'", "''")))
                                        .fetch().one())));
    }

    @GetMapping("/{id}/responses")
    public Flux<TicketResponse> getResponses(@PathVariable long id,
                                              Mono<Principal> principal) {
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
                                tenantId, id, request.content(), p.getName(), "USER")
                                .flatMap(saved -> resolveSchema(tenantId)
                                        .flatMap(schema -> databaseClient.sql(String.format(
                                                "SELECT status FROM %s.tickets WHERE id = %d",
                                                schema, id))
                                                .fetch()
                                                .one()
                                                .flatMap(row -> {
                                                    String status = (String) row.get("status");
                                                    if ("PENDING_INFO".equals(status)) {
                                                        return slaPauseService.resumeSla(tenantId, id)
                                                                .then(databaseClient.sql(String.format(
                                                                        "UPDATE %s.tickets SET status = 'IN_PROGRESS', updated_at = NOW() WHERE id = %d",
                                                                        schema, id))
                                                                        .fetch()
                                                                        .rowsUpdated()
                                                                        .then());
                                                    }
                                                    return Mono.empty();
                                                })
                                                .then(reassignToLastAgent(tenantId, id))
                                                .thenReturn(saved)))));
    }

    private Mono<Void> reassignToLastAgent(String tenantId, Long ticketId) {
        return resolveSchema(tenantId)
                .flatMap(schema -> databaseClient.sql(String.format(
                        "SELECT author FROM %s.ticket_responses "
                                + "WHERE ticket_id = %d AND author_role = 'AGENT' "
                                + "ORDER BY created_at DESC LIMIT 1",
                        schema, ticketId))
                        .fetch()
                        .one()
                        .flatMap(row -> {
                            String agent = ((String) row.get("author")).replace("'", "''");
                            return databaseClient.sql(String.format(
                                    "UPDATE %s.tickets SET assigned_to = '%s', updated_at = NOW() WHERE id = %d",
                                    schema, agent, ticketId))
                                    .fetch()
                                    .rowsUpdated()
                                    .then();
                        })
                        .onErrorResume(e -> {
                            log.warn("Could not reassign ticket {} to last agent: {}", ticketId, e.getMessage());
                            return Mono.empty();
                        }));
    }

    @PostMapping(value = "/{id}/attachments", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<TicketAttachment> uploadAttachment(@PathVariable long id,
                                                      @RequestPart("file") Mono<FilePart> filePartMono,
                                                      Mono<Principal> principal) {
        return TenantContext.getTenantId()
                .flatMap(tenantId -> filePartMono
                        .flatMap(fp -> storageService.store(tenantId, fp))
                        .flatMap(stored -> principal
                                .flatMap(p -> attachmentRepository.save(
                                        tenantId, id, stored.originalName(),
                                        stored.url(), stored.mimeType(), stored.size(), p.getName()))));
    }

    @GetMapping(value = "/{id}/attachments")
    public Flux<TicketAttachment> getAttachments(@PathVariable long id) {
        return TenantContext.getTenantId()
                .flatMapMany(tenantId -> attachmentRepository.findByTicketId(tenantId, id));
    }

    private Mono<String> resolveSchema(String tenantId) {
        return legacyTenantService.findBySlug(tenantId)
                .map(record -> record.schema());
    }

    public record AddResponseRequest(
        @NotBlank String content
    ) {}
}

package com.tusistema.ticket.infrastructure.persistence;

import com.tusistema.service.LegacyTenantService;
import com.tusistema.ticket.domain.TicketResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.OffsetDateTime;
import java.util.Map;

@Repository
public class TicketResponseRepository {

    private static final Logger log = LoggerFactory.getLogger(TicketResponseRepository.class);
    private final DatabaseClient databaseClient;
    private final LegacyTenantService legacyTenantService;

    public TicketResponseRepository(DatabaseClient databaseClient,
                                     LegacyTenantService legacyTenantService) {
        this.databaseClient = databaseClient;
        this.legacyTenantService = legacyTenantService;
    }

    public Mono<TicketResponse> save(String tenantId, Long ticketId, String content,
                                      String author, String authorRole) {
        return resolveSchema(tenantId)
                .flatMap(schema -> databaseClient.sql(String.format(
                        "INSERT INTO %s.ticket_responses (ticket_id, content, author, author_role) "
                                + "VALUES (%d, '%s', '%s', '%s') "
                                + "RETURNING id, ticket_id, content, author, author_role, created_at",
                        schema, ticketId,
                        content.replace("'", "''"),
                        author.replace("'", "''"),
                        authorRole.replace("'", "''")))
                        .fetch()
                        .one()
                        .map(this::toResponse));
    }

    public Flux<TicketResponse> findByTicketId(String tenantId, Long ticketId) {
        return resolveSchema(tenantId)
                .flatMapMany(schema -> databaseClient.sql(String.format(
                        "SELECT id, ticket_id, content, author, author_role, created_at "
                                + "FROM %s.ticket_responses WHERE ticket_id = %d ORDER BY created_at ASC",
                        schema, ticketId))
                        .fetch()
                        .all()
                        .map(this::toResponse));
    }

    @SuppressWarnings("unchecked")
    private TicketResponse toResponse(Map<String, Object> row) {
        return new TicketResponse(
                ((Number) row.get("id")).longValue(),
                ((Number) row.get("ticket_id")).longValue(),
                (String) row.get("content"),
                (String) row.get("author"),
                (String) row.get("author_role"),
                row.get("created_at") != null
                        ? ((java.time.LocalDateTime) row.get("created_at")).atOffset(java.time.ZoneOffset.UTC)
                        : OffsetDateTime.now()
        );
    }

    private Mono<String> resolveSchema(String tenantId) {
        return legacyTenantService.findBySlug(tenantId)
                .map(record -> record.schema());
    }
}

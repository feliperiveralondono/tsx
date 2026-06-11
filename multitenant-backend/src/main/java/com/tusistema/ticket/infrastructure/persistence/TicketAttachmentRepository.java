package com.tusistema.ticket.infrastructure.persistence;

import com.tusistema.service.LegacyTenantService;
import com.tusistema.ticket.domain.TicketAttachment;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.OffsetDateTime;
import java.util.Map;

@Repository
public class TicketAttachmentRepository {

    private static final Logger log = LoggerFactory.getLogger(TicketAttachmentRepository.class);
    private final DatabaseClient databaseClient;
    private final LegacyTenantService legacyTenantService;

    public TicketAttachmentRepository(DatabaseClient databaseClient,
                                       LegacyTenantService legacyTenantService) {
        this.databaseClient = databaseClient;
        this.legacyTenantService = legacyTenantService;
    }

    public Mono<TicketAttachment> save(String tenantId, Long ticketId, String fileName,
                                        String filePath, String mimeType, Long fileSize,
                                        String createdBy) {
        return resolveSchema(tenantId)
                .flatMap(schema -> databaseClient.sql(String.format(
                        "INSERT INTO %s.ticket_attachments (ticket_id, file_name, file_path, mime_type, file_size, created_by) "
                                + "VALUES (%d, '%s', '%s', '%s', %d, '%s') "
                                + "RETURNING id, ticket_id, file_name, file_path, mime_type, file_size, created_by, created_at",
                        schema, ticketId,
                        fileName.replace("'", "''"),
                        filePath.replace("'", "''"),
                        mimeType != null ? mimeType.replace("'", "''") : "",
                        fileSize != null ? fileSize : 0,
                        createdBy != null ? createdBy.replace("'", "''") : ""))
                        .fetch()
                        .one()
                        .map(this::toAttachment));
    }

    public Flux<TicketAttachment> findByTicketId(String tenantId, Long ticketId) {
        return resolveSchema(tenantId)
                .flatMapMany(schema -> databaseClient.sql(String.format(
                        "SELECT id, ticket_id, file_name, file_path, mime_type, file_size, created_by, created_at "
                                + "FROM %s.ticket_attachments WHERE ticket_id = %d ORDER BY created_at",
                        schema, ticketId))
                        .fetch()
                        .all()
                        .map(this::toAttachment));
    }

    @SuppressWarnings("unchecked")
    private TicketAttachment toAttachment(Map<String, Object> row) {
        return new TicketAttachment(
                ((Number) row.get("id")).longValue(),
                ((Number) row.get("ticket_id")).longValue(),
                (String) row.get("file_name"),
                (String) row.get("file_path"),
                (String) row.get("mime_type"),
                row.get("file_size") != null ? ((Number) row.get("file_size")).longValue() : 0,
                (String) row.get("created_by"),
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

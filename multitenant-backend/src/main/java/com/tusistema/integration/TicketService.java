package com.tusistema.integration;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.util.List;

@Service
public class TicketService {

    private static final Logger log = LoggerFactory.getLogger(TicketService.class);

    private final DatabaseClient databaseClient;

    public TicketService(DatabaseClient databaseClient) {
        this.databaseClient = databaseClient;
    }

    public Mono<Void> addTag(String schema, long ticketId, String tag) {
        return databaseClient.sql("""
                INSERT INTO %s.ticket_tags (ticket_id, tag, created_at)
                VALUES (:ticketId, :tag, NOW())
                ON CONFLICT (ticket_id, tag) DO NOTHING
                """.formatted(schema))
                .bind("ticketId", ticketId)
                .bind("tag", tag)
                .fetch()
                .rowsUpdated()
                .doOnSuccess(r -> log.info("Tag '{}' added to ticket #{}", tag, ticketId))
                .then();
    }

    public Mono<Void> addTags(String schema, long ticketId, List<String> tags) {
        if (tags.isEmpty()) return Mono.empty();
        return databaseClient.sql("""
                INSERT INTO %s.ticket_tags (ticket_id, tag, created_at)
                VALUES %s
                ON CONFLICT (ticket_id, tag) DO NOTHING
                """.formatted(schema, generateBatchPlaceholders(tags)))
                .bind("ticketId", ticketId)
                .fetch()
                .rowsUpdated()
                .then();
    }

    public Mono<Void> addInternalNote(String schema, long ticketId,
                                       String content, String author, boolean isAiGenerated) {
        return databaseClient.sql("""
                INSERT INTO %s.internal_notes (ticket_id, content, author, is_ai_generated, created_at)
                VALUES (:ticketId, :content, :author, :isAi, NOW())
                """.formatted(schema))
                .bind("ticketId", ticketId)
                .bind("content", content)
                .bind("author", author)
                .bind("isAi", isAiGenerated)
                .fetch()
                .rowsUpdated()
                .doOnSuccess(r -> log.info("Internal note added to ticket #{}", ticketId))
                .then();
    }

    public Mono<Void> updateStatus(String schema, long ticketId, String status) {
        return databaseClient.sql("""
                UPDATE %s.tickets SET status = :status, updated_at = NOW()
                WHERE id = :id
                """.formatted(schema))
                .bind("id", ticketId)
                .bind("status", status)
                .fetch()
                .rowsUpdated()
                .then();
    }

    public Mono<Boolean> hasTag(String schema, long ticketId, String tag) {
        return databaseClient.sql("""
                SELECT 1 FROM %s.ticket_tags
                WHERE ticket_id = :ticketId AND tag = :tag
                LIMIT 1
                """.formatted(schema))
                .bind("ticketId", ticketId)
                .bind("tag", tag)
                .fetch()
                .one()
                .hasElement();
    }

    private String generateBatchPlaceholders(List<String> tags) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < tags.size(); i++) {
            if (i > 0) sb.append(", ");
            sb.append("(:ticketId, '%s', NOW())".formatted(
                    tags.get(i).replace("'", "''")));
        }
        return sb.toString();
    }
}

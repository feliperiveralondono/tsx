package com.tusistema.integration;

import org.springframework.http.ResponseEntity;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/tickets")
public class TicketDetailController {

    private final DatabaseClient databaseClient;

    public TicketDetailController(DatabaseClient databaseClient) {
        this.databaseClient = databaseClient;
    }

    @GetMapping("/{id}")
    public Mono<ResponseEntity<TicketDetailDTO>> getTicketDetail(
            @RequestHeader("X-Tenant-ID") String tenantId,
            @PathVariable long id) {
        String schema = "tenant_" + tenantId;

        Mono<Map<String, Object>> ticketMono = databaseClient.sql("""
                SELECT id, title, description, type, status, priority,
                       assigned_to, user_id, created_at, updated_at
                FROM %s.tickets
                WHERE id = :id
                """.formatted(schema))
                .bind("id", id)
                .fetch()
                .one();

        Mono<List<String>> tagsMono = databaseClient.sql("""
                SELECT tag FROM %s.ticket_tags
                WHERE ticket_id = :ticketId
                ORDER BY created_at
                """.formatted(schema))
                .bind("ticketId", id)
                .fetch()
                .all()
                .map(row -> (String) row.get("tag"))
                .collectList();

        return Mono.zip(ticketMono, tagsMono)
                .map(tuple -> {
                    Map<String, Object> t = tuple.getT1();
                    List<String> tags = tuple.getT2();
                    boolean validated = tags.contains("PRE_APPROVED");

                    return ResponseEntity.ok(new TicketDetailDTO(
                            ((Number) t.get("id")).longValue(),
                            (String) t.get("title"),
                            (String) t.get("description"),
                            (String) t.get("type"),
                            (String) t.get("status"),
                            (String) t.get("priority"),
                            (String) t.get("assigned_to"),
                            t.get("user_id") != null ? ((Number) t.get("user_id")).longValue() : null,
                            String.valueOf(t.get("created_at")),
                            String.valueOf(t.get("updated_at")),
                            tags,
                            validated
                    ));
                })
                .switchIfEmpty(Mono.fromSupplier(() -> ResponseEntity.notFound().build()));
    }
}

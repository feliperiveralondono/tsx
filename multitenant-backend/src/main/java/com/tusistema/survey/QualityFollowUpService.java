package com.tusistema.survey;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

@Service
public class QualityFollowUpService {

    private static final Logger log = LoggerFactory.getLogger(QualityFollowUpService.class);

    private final DatabaseClient databaseClient;

    public QualityFollowUpService(DatabaseClient databaseClient) {
        this.databaseClient = databaseClient;
    }

    public Mono<Void> createFollowUp(String tenantId, long originalTicketId, String schema, int score, String feedback) {
        String title = "Seguimiento de Calidad — Ticket #" + originalTicketId
                + " (CSAT: " + score + "/5)";
        String description = "Este ticket de seguimiento se generó automáticamente porque el cliente "
                + "calificó con " + score + "/5 su experiencia en el ticket #" + originalTicketId + ".\n\n"
                + (feedback != null && !feedback.isBlank()
                    ? "Feedback del cliente: " + feedback : "Sin feedback adicional.");

        return databaseClient.sql("""
                INSERT INTO %s.tickets (title, description, status, priority, assigned_to, created_by, created_at, updated_at)
                VALUES (:title, :description, 'OPEN', 'HIGH', 'supervisor', 'system', NOW(), NOW())
                RETURNING id
                """.formatted(schema))
                .bind("title", title)
                .bind("description", description)
                .fetch()
                .one()
                .doOnSuccess(row -> {
                    long newId = ((Number) row.get("id")).longValue();
                    log.info("Quality follow-up ticket #{} created for original ticket #{} (tenant: {}, score: {})",
                            newId, originalTicketId, tenantId, score);
                })
                .then();
    }
}

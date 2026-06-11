package com.tusistema.ticket.infrastructure.persistence;

import com.tusistema.ticket.domain.SlaSnapshot;
import com.tusistema.ticket.domain.Ticket;
import com.tusistema.ticket.domain.TicketPriority;
import com.tusistema.ticket.domain.TicketRepository;
import com.tusistema.ticket.domain.TicketSource;
import com.tusistema.ticket.domain.TicketStatus;
import com.tusistema.service.LegacyTenantService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Mono;

import java.time.OffsetDateTime;
import java.util.Map;

@Repository
public class TicketR2dbcRepository implements TicketRepository {

    private static final Logger log = LoggerFactory.getLogger(TicketR2dbcRepository.class);
    private final DatabaseClient databaseClient;
    private final LegacyTenantService legacyTenantService;

    public TicketR2dbcRepository(DatabaseClient databaseClient,
                                  LegacyTenantService legacyTenantService) {
        this.databaseClient = databaseClient;
        this.legacyTenantService = legacyTenantService;
    }

    @Override
    public Mono<Ticket> save(Ticket ticket) {
        return resolveSchema(ticket.tenantId())
                .flatMap(schema -> {
                    String types = ticket.sla() != null
                            ? ", sla_priority, sla_response_time_minutes, sla_resolution_time_minutes, sla_deadline"
                            : "";
                    String values = ticket.sla() != null
                            ? String.format(", '%s', %d, %d, '%s'",
                                    ticket.sla().priority(),
                                    ticket.sla().responseTimeMinutes(),
                                    ticket.sla().resolutionTimeMinutes(),
                                    ticket.sla().deadline().toString())
                            : "";

                    boolean hasAssigned = ticket.assignedTo() != null && !ticket.assignedTo().isBlank();
                    String assignedCol = ", assigned_to";
                    String assignedVal = hasAssigned ? String.format(", '%s'", ticket.assignedTo().replace("'", "''")) : ", NULL";

                    String sql = String.format(
                            "INSERT INTO %s.tickets (title, description, status, priority, created_by, source%s%s) "
                                    + "VALUES ('%s', '%s', '%s', '%s', '%s', '%s'%s%s) "
                                    + "RETURNING id, title, description, status, priority, assigned_to, created_by, source, "
                                    + "sla_priority, sla_response_time_minutes, sla_resolution_time_minutes, sla_deadline, "
                                    + "created_at, updated_at",
                            schema,
                            types,
                            assignedCol,
                            ticket.title().replace("'", "''"),
                            ticket.description() != null ? ticket.description().replace("'", "''") : "",
                            ticket.status().name(),
                            ticket.priority().name(),
                            ticket.createdBy(),
                            ticket.source().name(),
                            values,
                            assignedVal
                    );

                    log.debug("Inserting ticket in schema {}: {}", schema, sql.substring(0, Math.min(sql.length(), 200)));
                    return databaseClient.sql(sql)
                            .fetch()
                            .one()
                            .map(this::toTicket);
                });
    }

    @SuppressWarnings("unchecked")
    private Ticket toTicket(Map<String, Object> row) {
        Long id = ((Number) row.get("id")).longValue();
        String title = (String) row.get("title");
        String description = (String) row.get("description");
        String statusStr = (String) row.get("status");
        String priorityStr = (String) row.get("priority");
        String createdBy = (String) row.get("created_by");
        String sourceStr = row.get("source") != null ? (String) row.get("source") : "API";
        TicketSource source = TicketSource.valueOf(sourceStr);
        OffsetDateTime createdAt = row.get("created_at") != null
                ? ((java.time.LocalDateTime) row.get("created_at")).atOffset(java.time.ZoneOffset.UTC)
                : null;
        OffsetDateTime updatedAt = row.get("updated_at") != null
                ? ((java.time.LocalDateTime) row.get("updated_at")).atOffset(java.time.ZoneOffset.UTC)
                : null;

        SlaSnapshot sla = null;
        if (row.get("sla_deadline") != null) {
            String slaPriority = (String) row.get("sla_priority");
            int responseMin = row.get("sla_response_time_minutes") != null
                    ? ((Number) row.get("sla_response_time_minutes")).intValue() : 0;
            int resolutionMin = row.get("sla_resolution_time_minutes") != null
                    ? ((Number) row.get("sla_resolution_time_minutes")).intValue() : 0;
            OffsetDateTime deadline = (OffsetDateTime) row.get("sla_deadline");
            sla = new SlaSnapshot(slaPriority, responseMin, resolutionMin, deadline);
        }

        String assignedTo = (String) row.get("assigned_to");

        return new Ticket(id, null, title, description,
                TicketPriority.valueOf(priorityStr),
                TicketStatus.valueOf(statusStr),
                assignedTo, createdBy, source, sla, createdAt, updatedAt);
    }

    private Mono<String> resolveSchema(String tenantId) {
        return legacyTenantService.findBySlug(tenantId)
                .map(record -> record.schema());
    }
}

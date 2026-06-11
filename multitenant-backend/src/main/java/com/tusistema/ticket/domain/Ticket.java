package com.tusistema.ticket.domain;

import com.fasterxml.jackson.annotation.JsonAutoDetect;
import java.time.OffsetDateTime;

@JsonAutoDetect(fieldVisibility = JsonAutoDetect.Visibility.ANY)
public class Ticket {

    private final Long id;
    private final String tenantId;
    private final String title;
    private final String description;
    private final TicketPriority priority;
    private final TicketStatus status;
    private final String assignedTo;
    private final String createdBy;
    private final TicketSource source;
    private final SlaSnapshot sla;
    private final OffsetDateTime createdAt;
    private final OffsetDateTime updatedAt;

    public Ticket(Long id, String tenantId, String title, String description,
                  TicketPriority priority, TicketStatus status, String assignedTo,
                  String createdBy, TicketSource source, SlaSnapshot sla,
                  OffsetDateTime createdAt, OffsetDateTime updatedAt) {
        this.id = id;
        this.tenantId = tenantId;
        this.title = title;
        this.description = description;
        this.priority = priority;
        this.status = status;
        this.assignedTo = assignedTo;
        this.createdBy = createdBy;
        this.source = source;
        this.sla = sla;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public static Ticket create(String tenantId, String title, String description,
                                 TicketPriority priority, String createdBy,
                                 TicketSource source, SlaSnapshot sla) {
        return create(tenantId, title, description, priority, createdBy, source, sla, null);
    }

    public static Ticket create(String tenantId, String title, String description,
                                 TicketPriority priority, String createdBy,
                                 TicketSource source, SlaSnapshot sla, String assignedTo) {
        var now = OffsetDateTime.now();
        return new Ticket(null, tenantId, title, description, priority,
                TicketStatus.OPEN, assignedTo, createdBy, source, sla, now, now);
    }

    public Ticket withId(Long id) {
        return new Ticket(id, tenantId, title, description, priority, status,
                assignedTo, createdBy, source, sla, createdAt, updatedAt);
    }

    public Long id() { return id; }
    public String tenantId() { return tenantId; }
    public String title() { return title; }
    public String description() { return description; }
    public TicketPriority priority() { return priority; }
    public TicketStatus status() { return status; }
    public String assignedTo() { return assignedTo; }
    public String createdBy() { return createdBy; }
    public TicketSource source() { return source; }
    public SlaSnapshot sla() { return sla; }
    public OffsetDateTime createdAt() { return createdAt; }
    public OffsetDateTime updatedAt() { return updatedAt; }
}

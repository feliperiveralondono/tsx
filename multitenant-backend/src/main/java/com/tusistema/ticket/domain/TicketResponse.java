package com.tusistema.ticket.domain;

import com.fasterxml.jackson.annotation.JsonAutoDetect;
import java.time.OffsetDateTime;

@JsonAutoDetect(fieldVisibility = JsonAutoDetect.Visibility.ANY)
public class TicketResponse {

    private final Long id;
    private final Long ticketId;
    private final String content;
    private final String author;
    private final String authorRole;
    private final OffsetDateTime createdAt;

    public TicketResponse(Long id, Long ticketId, String content, String author,
                          String authorRole, OffsetDateTime createdAt) {
        this.id = id;
        this.ticketId = ticketId;
        this.content = content;
        this.author = author;
        this.authorRole = authorRole;
        this.createdAt = createdAt;
    }

    public Long id() { return id; }
    public Long ticketId() { return ticketId; }
    public String content() { return content; }
    public String author() { return author; }
    public String authorRole() { return authorRole; }
    public OffsetDateTime createdAt() { return createdAt; }
}

package com.tusistema.ticket.application;

import com.tusistema.ticket.domain.TicketSource;

public record CreateTicketCommand(
    String title,
    String description,
    String priority,
    String createdBy,
    TicketSource source
) {

    public CreateTicketCommand(String title, String description, String priority) {
        this(title, description, priority, null, TicketSource.API);
    }
}

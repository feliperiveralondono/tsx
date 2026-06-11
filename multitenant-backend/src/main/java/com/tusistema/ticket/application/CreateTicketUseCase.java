package com.tusistema.ticket.application;

import com.tusistema.ticket.domain.Ticket;
import reactor.core.publisher.Mono;

public interface CreateTicketUseCase {
    Mono<Ticket> execute(CreateTicketCommand command);
}

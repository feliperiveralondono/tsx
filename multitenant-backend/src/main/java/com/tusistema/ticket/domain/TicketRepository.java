package com.tusistema.ticket.domain;

import reactor.core.publisher.Mono;

public interface TicketRepository {
    Mono<Ticket> save(Ticket ticket);
}

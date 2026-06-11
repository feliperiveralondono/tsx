package com.tusistema.escalation;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.socket.WebSocketHandler;
import org.springframework.web.reactive.socket.WebSocketSession;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.core.publisher.Sinks;

@Component
public class EscalationWebSocketHandler implements WebSocketHandler {

    private static final Logger log = LoggerFactory.getLogger(EscalationWebSocketHandler.class);
    private final Sinks.Many<EscalationEvent> sink = Sinks.many().multicast().directBestEffort();

    @Override
    public Mono<Void> handle(WebSocketSession session) {
        return session.send(
                sink.asFlux()
                        .map(event -> session.textMessage(
                                "{\"type\":\"ESCALATION\",\"ticketId\":%d,\"action\":\"%s\",\"target\":\"%s\"}"
                                        .formatted(event.ticketId(), event.action(), event.targetRole())
                        ))
        );
    }

    public void emit(EscalationEvent event) {
        sink.tryEmitNext(event);
        log.info("WebSocket event emitted: ticket={}, action={}, target={}",
                event.ticketId(), event.action(), event.targetRole());
    }
}

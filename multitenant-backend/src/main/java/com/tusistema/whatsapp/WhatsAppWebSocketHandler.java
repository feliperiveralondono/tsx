package com.tusistema.whatsapp;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tusistema.whatsapp.model.WhatsAppEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.socket.WebSocketHandler;
import org.springframework.web.reactive.socket.WebSocketSession;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.core.publisher.Sinks;

@Component
public class WhatsAppWebSocketHandler implements WebSocketHandler {

    private static final Logger log = LoggerFactory.getLogger(WhatsAppWebSocketHandler.class);
    private final Sinks.Many<WhatsAppEvent> sink = Sinks.many().multicast().directBestEffort();
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public Mono<Void> handle(WebSocketSession session) {
        return session.send(
                sink.asFlux()
                        .map(event -> {
                            try {
                                return session.textMessage(objectMapper.writeValueAsString(event));
                            } catch (JsonProcessingException e) {
                                log.error("Failed to serialize event", e);
                                return session.textMessage("{}");
                            }
                        })
        );
    }

    public void emit(WhatsAppEvent event) {
        sink.tryEmitNext(event);
        log.info("WhatsApp event emitted: type={}, chatId={}, from={}",
                event.type(), event.chatId(), event.fromNumber());
    }
}

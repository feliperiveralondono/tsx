package com.tusistema.trend;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.socket.WebSocketHandler;
import org.springframework.web.reactive.socket.WebSocketSession;
import reactor.core.publisher.Mono;
import reactor.core.publisher.Sinks;
import java.util.Map;

@Component
public class TrendWebSocketHandler implements WebSocketHandler {

    private static final Logger log = LoggerFactory.getLogger(TrendWebSocketHandler.class);
    private final Sinks.Many<TrendAlert> sink = Sinks.many().multicast().directBestEffort();
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public Mono<Void> handle(WebSocketSession session) {
        return session.send(
                sink.asFlux()
                        .map(alert -> {
                            try {
                                return session.textMessage(objectMapper.writeValueAsString(
                                        Map.of("type", "TREND_ALERT", "data", alert)));
                            } catch (JsonProcessingException e) {
                                log.error("Failed to serialize trend alert", e);
                                return session.textMessage("{}");
                            }
                        })
        );
    }

    public void emit(TrendAlert alert) {
        sink.tryEmitNext(alert);
        log.info("Trend alert emitted: topic={}, growth={}%", alert.clusterTopic(), Math.round(alert.growthPercent()));
    }
}

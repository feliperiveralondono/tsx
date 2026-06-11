package com.tusistema.escalation;

import com.tusistema.trend.TrendWebSocketHandler;
import com.tusistema.whatsapp.WhatsAppWebSocketHandler;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.reactive.HandlerMapping;
import org.springframework.web.reactive.handler.SimpleUrlHandlerMapping;
import org.springframework.web.reactive.socket.WebSocketHandler;

import java.util.Map;

@Configuration
public class WebSocketConfig {

    @Bean
    public HandlerMapping webSocketMapping(EscalationWebSocketHandler escalationHandler,
                                            WhatsAppWebSocketHandler whatsAppHandler,
                                            TrendWebSocketHandler trendHandler) {
        return new SimpleUrlHandlerMapping(Map.of(
                "/ws/escalations", (WebSocketHandler) escalationHandler,
                "/ws/whatsapp", (WebSocketHandler) whatsAppHandler,
                "/ws/trends", (WebSocketHandler) trendHandler
        ), -1);
    }
}

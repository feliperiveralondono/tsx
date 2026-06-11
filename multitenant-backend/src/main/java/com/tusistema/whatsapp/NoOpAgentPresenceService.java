package com.tusistema.whatsapp;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.core.publisher.Sinks;

import java.util.Collections;
import java.util.Set;

@Service
@ConditionalOnProperty(name = "spring.redis.enabled", havingValue = "false", matchIfMissing = true)
public class NoOpAgentPresenceService implements AgentPresenceService {

    private static final Logger log = LoggerFactory.getLogger(NoOpAgentPresenceService.class);
    private final Sinks.Many<PresenceEvent> eventSink = Sinks.many().multicast().directBestEffort();

    @Override
    public Mono<Void> joinChat(String tenantId, String chatId, String agentId) {
        log.debug("No-op: agent {} joined chat {} (tenant {})", agentId, chatId, tenantId);
        return emitChange(tenantId, chatId, agentId, "JOINED");
    }

    @Override
    public Mono<Void> leaveChat(String tenantId, String chatId, String agentId) {
        log.debug("No-op: agent {} left chat {} (tenant {})", agentId, chatId, tenantId);
        return emitChange(tenantId, chatId, agentId, "LEFT");
    }

    @Override
    public Mono<Set<String>> getAgentsInChat(String tenantId, String chatId) {
        return Mono.just(Collections.emptySet());
    }

    @Override
    public Mono<Void> heartbeat(String tenantId, String chatId, String agentId) {
        return Mono.empty();
    }

    @Override
    public Flux<PresenceEvent> events(String tenantId) {
        return eventSink.asFlux()
                .filter(e -> tenantId.equals(e.tenantId()));
    }

    private Mono<Void> emitChange(String tenantId, String chatId, String agentId, String type) {
        PresenceEvent event = new PresenceEvent(tenantId, chatId, agentId, type, System.currentTimeMillis());
        return Mono.fromRunnable(() -> eventSink.tryEmitNext(event));
    }
}

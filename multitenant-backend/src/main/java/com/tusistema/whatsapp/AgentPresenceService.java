package com.tusistema.whatsapp;

import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.Set;

public interface AgentPresenceService {

    Mono<Void> joinChat(String tenantId, String chatId, String agentId);
    Mono<Void> leaveChat(String tenantId, String chatId, String agentId);
    Mono<Set<String>> getAgentsInChat(String tenantId, String chatId);
    Mono<Void> heartbeat(String tenantId, String chatId, String agentId);
    Flux<PresenceEvent> events(String tenantId);

    record PresenceEvent(String tenantId, String chatId, String agentId, String type, long timestamp) {}
}

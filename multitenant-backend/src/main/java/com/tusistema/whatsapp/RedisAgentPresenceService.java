package com.tusistema.whatsapp;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.redis.core.ReactiveRedisTemplate;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.core.publisher.Sinks;

import java.time.Duration;
import java.util.Set;

@Service
@ConditionalOnProperty(name = "spring.redis.enabled", havingValue = "true", matchIfMissing = false)
public class RedisAgentPresenceService implements AgentPresenceService {

    private static final Logger log = LoggerFactory.getLogger(RedisAgentPresenceService.class);
    private static final Duration PRESENCE_TTL = Duration.ofSeconds(30);
    private static final String KEY_PREFIX = "presence:";

    private final ReactiveRedisTemplate<String, String> redisTemplate;
    private final Sinks.Many<PresenceEvent> eventSink = Sinks.many().multicast().directBestEffort();

    public RedisAgentPresenceService(ReactiveRedisTemplate<String, String> redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    @Override
    public Mono<Void> joinChat(String tenantId, String chatId, String agentId) {
        String key = presenceKey(tenantId, chatId);
        log.info("Agent {} joined chat {} (tenant {})", agentId, chatId, tenantId);
        return redisTemplate.opsForSet().add(key, agentId)
                .then(redisTemplate.expire(key, PRESENCE_TTL))
                .then(emitChange(tenantId, chatId, agentId, "JOINED"))
                .then();
    }

    @Override
    public Mono<Void> leaveChat(String tenantId, String chatId, String agentId) {
        String key = presenceKey(tenantId, chatId);
        log.info("Agent {} left chat {} (tenant {})", agentId, chatId, tenantId);
        return redisTemplate.opsForSet().remove(key, agentId)
                .then(emitChange(tenantId, chatId, agentId, "LEFT"))
                .then();
    }

    @Override
    public Mono<Set<String>> getAgentsInChat(String tenantId, String chatId) {
        String key = presenceKey(tenantId, chatId);
        return redisTemplate.opsForSet().members(key)
                .collectList()
                .map(agents -> Set.copyOf(agents));
    }

    @Override
    public Mono<Void> heartbeat(String tenantId, String chatId, String agentId) {
        String key = presenceKey(tenantId, chatId);
        return redisTemplate.opsForSet().add(key, agentId)
                .then(redisTemplate.expire(key, PRESENCE_TTL))
                .then();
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

    private static String presenceKey(String tenantId, String chatId) {
        return KEY_PREFIX + tenantId + ":" + chatId;
    }
}

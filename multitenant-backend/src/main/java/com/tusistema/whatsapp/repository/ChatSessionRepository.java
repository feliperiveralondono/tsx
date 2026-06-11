package com.tusistema.whatsapp.repository;

import com.tusistema.whatsapp.model.ChatSession;
import org.springframework.data.mongodb.repository.ReactiveMongoRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@Repository
public interface ChatSessionRepository extends ReactiveMongoRepository<ChatSession, String> {
    Flux<ChatSession> findByTenantIdOrderByLastMessageAtDesc(String tenantId);
    Mono<ChatSession> findByTenantIdAndChatId(String tenantId, String chatId);
    Flux<ChatSession> findByAssignedTo(String agentId);
}

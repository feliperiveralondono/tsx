package com.tusistema.whatsapp.repository;

import com.tusistema.whatsapp.model.WhatsAppMessage;
import org.springframework.data.mongodb.repository.ReactiveMongoRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;

@Repository
public interface WhatsAppMessageRepository extends ReactiveMongoRepository<WhatsAppMessage, String> {
    Flux<WhatsAppMessage> findByChatIdOrderByCreatedAtAsc(String chatId);
    Flux<WhatsAppMessage> findByTenantIdAndChatIdOrderByCreatedAtAsc(String tenantId, String chatId);
}

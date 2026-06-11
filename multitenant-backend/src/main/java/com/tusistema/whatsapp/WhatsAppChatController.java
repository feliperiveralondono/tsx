package com.tusistema.whatsapp;

import com.tusistema.config.TenantContext;
import com.tusistema.whatsapp.model.ChatSession;
import com.tusistema.whatsapp.model.WhatsAppMessage;
import com.tusistema.whatsapp.repository.ChatSessionRepository;
import com.tusistema.whatsapp.repository.WhatsAppMessageRepository;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/whatsapp")
public class WhatsAppChatController {

    private final ChatSessionRepository sessionRepository;
    private final WhatsAppMessageRepository messageRepository;
    private final WhatsAppApiClient whatsAppApiClient;

    public WhatsAppChatController(ChatSessionRepository sessionRepository,
                                   WhatsAppMessageRepository messageRepository,
                                   WhatsAppApiClient whatsAppApiClient) {
        this.sessionRepository = sessionRepository;
        this.messageRepository = messageRepository;
        this.whatsAppApiClient = whatsAppApiClient;
    }

    @GetMapping("/sessions")
    public Flux<ChatSession> getSessions() {
        return TenantContext.getTenantId()
                .defaultIfEmpty("demo")
                .flatMapMany(sessionRepository::findByTenantIdOrderByLastMessageAtDesc);
    }

    @GetMapping("/chats/{chatId}/messages")
    public Flux<WhatsAppMessage> getMessages(@PathVariable String chatId) {
        return TenantContext.getTenantId()
                .defaultIfEmpty("demo")
                .flatMapMany(tenantId ->
                        messageRepository.findByTenantIdAndChatIdOrderByCreatedAtAsc(tenantId, chatId));
    }

    @PostMapping("/chats/{chatId}/send")
    public Mono<WhatsAppMessage> sendMessage(@PathVariable String chatId,
                                              @RequestBody Map<String, String> body) {
        String content = body.getOrDefault("content", "");
        String toNumber = chatId.startsWith("wa_") ? chatId.substring(3) : chatId;

        return TenantContext.getTenantId()
                .defaultIfEmpty("demo")
                .flatMap(tenantId -> {
                    WhatsAppMessage msg = new WhatsAppMessage(
                            null, tenantId, chatId, "agent", chatId,
                            content, null, null, null,
                            "OUTBOUND", "RECEIVED", "agent",
                            null, Instant.now(), null
                    );
                    return whatsAppApiClient.sendTextMessage(tenantId, toNumber, content)
                            .then(messageRepository.save(msg));
                });
    }

    @PostMapping("/chats/{chatId}/read")
    public Mono<Void> markAsRead(@PathVariable String chatId,
                                  @RequestBody Map<String, String> body) {
        String agentId = body.getOrDefault("agentId", "unknown");
        return TenantContext.getTenantId()
                .defaultIfEmpty("demo")
                .flatMap(tenantId -> sessionRepository.findByTenantIdAndChatId(tenantId, chatId)
                        .flatMap(session -> {
                            List<String> agents = new java.util.ArrayList<>(session.agentsReading());
                            if (!agents.contains(agentId)) {
                                agents.add(agentId);
                            }
                            ChatSession updated = new ChatSession(
                                    session.id(), session.tenantId(), session.chatId(),
                                    session.customerPhone(), session.customerName(),
                                    session.assignedTo(), session.status(),
                                    session.lastMessageAt(), session.lastMessagePreview(),
                                    0, agents
                            );
                            return sessionRepository.save(updated);
                        })
                        .then(messageRepository.findByTenantIdAndChatIdOrderByCreatedAtAsc(tenantId, chatId)
                                .filter(msg -> msg.readAt() == null)
                                .flatMap(msg -> messageRepository.save(new WhatsAppMessage(
                                        msg.id(), msg.tenantId(), msg.chatId(),
                                        msg.fromNumber(), msg.toNumber(),
                                        msg.content(), msg.mediaUrl(), msg.mediaType(),
                                        msg.mediaMimeType(), msg.direction(), "READ",
                                        msg.agentId(), msg.waMessageId(),
                                        msg.createdAt(), Instant.now()
                                )))
                                .then()));
    }
}

package com.tusistema.whatsapp;

import com.tusistema.ticket.application.WhatsAppTicketHandler;
import com.tusistema.whatsapp.config.WhatsAppRateLimiter;
import com.tusistema.whatsapp.model.*;
import com.tusistema.whatsapp.repository.ChatSessionRepository;
import com.tusistema.whatsapp.repository.WhatsAppMessageRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.Instant;
import java.util.List;

@Service
public class WhatsAppService {

    private static final Logger log = LoggerFactory.getLogger(WhatsAppService.class);

    private final WhatsAppMessageRepository messageRepository;
    private final ChatSessionRepository sessionRepository;
    private final UserIdentificationService userService;
    private final WhatsAppApiClient whatsAppApiClient;
    private final WhatsAppRateLimiter rateLimiter;
    private final WhatsAppWebSocketHandler webSocketHandler;
    private final WhatsAppTicketHandler whatsAppTicketHandler;

    public WhatsAppService(WhatsAppMessageRepository messageRepository,
                           ChatSessionRepository sessionRepository,
                           UserIdentificationService userService,
                           WhatsAppApiClient whatsAppApiClient,
                           WhatsAppRateLimiter rateLimiter,
                           WhatsAppWebSocketHandler webSocketHandler,
                           WhatsAppTicketHandler whatsAppTicketHandler) {
        this.messageRepository = messageRepository;
        this.sessionRepository = sessionRepository;
        this.userService = userService;
        this.whatsAppApiClient = whatsAppApiClient;
        this.rateLimiter = rateLimiter;
        this.webSocketHandler = webSocketHandler;
        this.whatsAppTicketHandler = whatsAppTicketHandler;
    }

    public Mono<Void> processIncoming(String tenantId, String schema,
                                       WhatsAppWebhookPayload payload) {
        if (payload == null || payload.entry() == null) return Mono.empty();

        return Flux.fromIterable(payload.entry())
                .flatMap(entry -> Flux.fromIterable(entry.changes()))
                .filter(change -> "messages".equals(change.field()))
                .flatMap(change -> processValue(tenantId, schema, change.value()))
                .then();
    }

    private Mono<Void> processValue(String tenantId, String schema,
                                     WhatsAppWebhookPayload.Value value) {
        if (value == null || value.messages() == null) return Mono.empty();

        String businessPhone = value.metadata() != null
                ? value.metadata().displayPhoneNumber() : "";

        return Flux.fromIterable(value.messages())
                .flatMap(msg -> processMessage(tenantId, schema, value.contacts(), businessPhone, msg))
                .then();
    }

    private Mono<Void> processMessage(String tenantId, String schema,
                                       List<WhatsAppWebhookPayload.Contact> contacts,
                                       String businessPhone,
                                       WhatsAppWebhookPayload.Message msg) {
        String fromNumber = msg.from() != null ? msg.from() : "unknown";
        String displayName = resolveContactName(contacts, fromNumber);

        String chatId = "wa_" + fromNumber;

        return rateLimiter.isAllowed(tenantId)
                .flatMap(allowed -> {
                    if (!allowed) {
                        log.warn("Rate limit exceeded for tenant: {}", tenantId);
                        return Mono.error(new RuntimeException("Rate limit exceeded"));
                    }

                    return userService.identifyOrCreate(schema, fromNumber, displayName)
                            .flatMap(userInfo -> processContent(tenantId, chatId, fromNumber, businessPhone, msg)
                                    .flatMap(content -> saveMessage(tenantId, chatId, fromNumber, businessPhone, content, msg))
                                    .flatMap(saved -> updateSession(tenantId, chatId, fromNumber, displayName, saved)
                                            .then(notifyFrontend(tenantId, chatId, saved, displayName)))
                            );
                })
                .onErrorResume(e -> {
                    log.error("Failed to process message for tenant {}: {}", tenantId, e.getMessage());
                    return Mono.empty();
                })
                .then();
    }

    private Mono<ProcessedContent> processContent(String tenantId, String chatId,
                                                   String fromNumber, String businessPhone,
                                                   WhatsAppWebhookPayload.Message msg) {
        String type = msg.type() != null ? msg.type() : "text";

        if ("text".equals(type) && msg.text() != null) {
            return Mono.just(new ProcessedContent(msg.text().body(), null, "TEXT", null));
        }

        String mediaId = resolveMediaId(msg);
        String mimeType = resolveMediaMimeType(msg);

        if (mediaId != null) {
            return whatsAppApiClient.downloadMedia(mediaId, mimeType, tenantId)
                    .map(url -> new ProcessedContent("", url, type.toUpperCase(), mimeType));
        }

        return Mono.just(new ProcessedContent("[Media not available]", null, type.toUpperCase(), null));
    }

    private Mono<WhatsAppMessage> saveMessage(String tenantId, String chatId,
                                               String fromNumber, String businessPhone,
                                               ProcessedContent content,
                                               WhatsAppWebhookPayload.Message msg) {
        WhatsAppMessage message = new WhatsAppMessage(
                null, tenantId, chatId, fromNumber, businessPhone,
                content.content(), content.mediaUrl(), content.mediaType(),
                content.mimeType(), "INBOUND", "RECEIVED", null,
                msg.id(), Instant.now(), null
        );
        return messageRepository.save(message);
    }

    private Mono<ChatSession> updateSession(String tenantId, String chatId,
                                              String customerPhone, String customerName,
                                              WhatsAppMessage message) {
        String preview = message.content() != null && !message.content().isBlank()
                ? message.content().substring(0, Math.min(80, message.content().length()))
                : "[" + message.mediaType() + "]";

        return sessionRepository.findByTenantIdAndChatId(tenantId, chatId)
                .flatMap(existing -> {
                    ChatSession updated = new ChatSession(
                            existing.id(), existing.tenantId(), existing.chatId(),
                            existing.customerPhone(), existing.customerName(),
                            existing.assignedTo(), existing.status(),
                            Instant.now(), preview,
                            existing.unreadCount() + 1, existing.agentsReading()
                    );
                    return sessionRepository.save(updated);
                })
                .switchIfEmpty(Mono.defer(() -> {
                    ChatSession newSession = new ChatSession(
                            null, tenantId, chatId, customerPhone, customerName,
                            null, "ACTIVE", Instant.now(), preview, 1, List.of()
                    );
                    return sessionRepository.save(newSession)
                            .flatMap(saved -> whatsAppTicketHandler
                                    .createFromWhatsApp(tenantId, customerName, customerPhone,
                                            message.content() != null ? message.content() : preview)
                                    .thenReturn(saved));
                }));
    }

    private Mono<Void> notifyFrontend(String tenantId, String chatId,
                                       WhatsAppMessage message, String customerName) {
        WhatsAppEvent event = new WhatsAppEvent(
                "NEW_MESSAGE", tenantId, chatId, message.id(),
                message.fromNumber(), message.content(),
                message.mediaUrl(), message.mediaType(),
                message.direction(), customerName, System.currentTimeMillis()
        );
        return Mono.fromRunnable(() -> webSocketHandler.emit(event));
    }

    private String resolveContactName(List<WhatsAppWebhookPayload.Contact> contacts, String waId) {
        if (contacts == null) return waId;
        return contacts.stream()
                .filter(c -> waId.equals(c.waId()))
                .findFirst()
                .map(c -> c.profile() != null ? c.profile().name() : waId)
                .orElse(waId);
    }

    private String resolveMediaId(WhatsAppWebhookPayload.Message msg) {
        if (msg.image() != null) return msg.image().id();
        if (msg.audio() != null) return msg.audio().id();
        if (msg.document() != null) return msg.document().id();
        if (msg.video() != null) return msg.video().id();
        return null;
    }

    private String resolveMediaMimeType(WhatsAppWebhookPayload.Message msg) {
        if (msg.image() != null) return msg.image().mimeType();
        if (msg.audio() != null) return msg.audio().mimeType();
        if (msg.document() != null) return msg.document().mimeType();
        if (msg.video() != null) return msg.video().mimeType();
        return null;
    }

    private record ProcessedContent(String content, String mediaUrl, String mediaType, String mimeType) {}
}

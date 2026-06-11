package com.tusistema.whatsapp.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document("whatsapp_messages")
public record WhatsAppMessage(
    @Id String id,
    String tenantId,
    String chatId,
    String fromNumber,
    String toNumber,
    String content,
    String mediaUrl,
    String mediaType,
    String mediaMimeType,
    String direction,
    String status,
    String agentId,
    String waMessageId,
    Instant createdAt,
    Instant readAt
) {}

package com.tusistema.whatsapp.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.List;

@Document("chat_sessions")
public record ChatSession(
    @Id String id,
    String tenantId,
    String chatId,
    String customerPhone,
    String customerName,
    String assignedTo,
    String status,
    Instant lastMessageAt,
    String lastMessagePreview,
    int unreadCount,
    List<String> agentsReading
) {}

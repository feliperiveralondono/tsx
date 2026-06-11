package com.tusistema.whatsapp.model;

public record WhatsAppEvent(
    String type,
    String tenantId,
    String chatId,
    String messageId,
    String fromNumber,
    String content,
    String mediaUrl,
    String mediaType,
    String direction,
    String customerName,
    long timestamp
) {}

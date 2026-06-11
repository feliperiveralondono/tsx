package com.tusistema.email;

import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Table;

@Table("whatsapp_settings")
public record WhatsAppSettings(
    @Id Long id,
    String tenantId,
    String phoneNumberId,
    String apiToken,
    String verifyToken,
    String businessAccountId,
    Boolean active
) {}

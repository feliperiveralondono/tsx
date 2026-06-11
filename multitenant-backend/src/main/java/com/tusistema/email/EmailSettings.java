package com.tusistema.email;

import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Table;

@Table("email_settings")
public record EmailSettings(
    @Id Long id,
    String tenantId,
    String provider,
    String smtpHost,
    Integer smtpPort,
    String smtpUsername,
    String smtpPassword,
    String fromEmail,
    String fromName,
    Boolean active,
    String properties
) {}

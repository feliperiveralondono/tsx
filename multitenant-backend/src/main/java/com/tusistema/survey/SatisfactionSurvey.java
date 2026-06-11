package com.tusistema.survey;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.Instant;

@Document("satisfaction_surveys")
public record SatisfactionSurvey(
    @Id String id,
    String tenantId,
    long ticketId,
    String ticketTitle,
    String customerPhone,
    String customerName,
    int score,
    String feedback,
    String tokenId,
    boolean qualityFollowUpCreated,
    Instant submittedAt,
    Instant tokenExpiresAt
) {}

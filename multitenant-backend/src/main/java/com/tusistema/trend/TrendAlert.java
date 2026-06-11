package com.tusistema.trend;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document("trend_alerts")
public record TrendAlert(
    @Id String id,
    String tenantId,
    String clusterId,
    String clusterTopic,
    double growthPercent,
    int avgCount,
    int currentCount,
    String message,
    String severity,
    Instant createdAt,
    boolean acknowledged
) {}

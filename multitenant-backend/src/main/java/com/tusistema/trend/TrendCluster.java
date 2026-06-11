package com.tusistema.trend;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDate;
import java.util.List;

@Document("trend_clusters")
public record TrendCluster(
    @Id String id,
    String tenantId,
    String topic,
    List<String> keywords,
    List<Long> ticketIds,
    int count,
    LocalDate periodStart,
    LocalDate periodEnd,
    double avgDailyCount,
    boolean alertTriggered
) {}

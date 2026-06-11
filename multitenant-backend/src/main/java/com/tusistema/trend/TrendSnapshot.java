package com.tusistema.trend;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDate;
import java.util.Map;

@Document("trend_snapshots")
public record TrendSnapshot(
    @Id String id,
    String tenantId,
    LocalDate date,
    Map<String, Map<String, Integer>> heatmap
) {}

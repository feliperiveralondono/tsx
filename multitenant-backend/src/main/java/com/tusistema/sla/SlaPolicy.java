package com.tusistema.sla;

public record SlaPolicy(
    Long id,
    String tenantId,
    String priority,
    int responseTimeMinutes,
    int resolutionTimeMinutes
) {}

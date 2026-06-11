package com.tusistema.escalation;

public record EscalationRule(
    Long id,
    String tenantId,
    String priority,
    int thresholdPercent,
    String action,
    String targetRole
) {}

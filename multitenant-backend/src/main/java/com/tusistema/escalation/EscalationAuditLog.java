package com.tusistema.escalation;

import java.time.Instant;

public record EscalationAuditLog(
    String id,
    long ticketId,
    String tenantId,
    String priority,
    int thresholdPercent,
    String action,
    String targetRole,
    String assignedTo,
    Instant timestamp
) {

    public static EscalationAuditLog create(long ticketId, String tenantId, EscalationRule rule,
                                             String assignedTo) {
        return new EscalationAuditLog(
                null, ticketId, tenantId, rule.priority(),
                rule.thresholdPercent(), rule.action(), rule.targetRole(),
                assignedTo, Instant.now()
        );
    }
}

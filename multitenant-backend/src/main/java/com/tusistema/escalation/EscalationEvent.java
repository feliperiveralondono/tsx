package com.tusistema.escalation;

public record EscalationEvent(
    long ticketId,
    String tenantId,
    String action,
    String targetRole
) {}

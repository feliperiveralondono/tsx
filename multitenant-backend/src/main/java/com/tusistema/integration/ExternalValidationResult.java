package com.tusistema.integration;

public record ExternalValidationResult(
    boolean approved,
    int availableDays,
    int requestedDays,
    String employeeName,
    String message
) {}

package com.tusistema.model;

public record ProvisioningStatus(
    String tenantId,
    String step,
    int percentage,
    String message
) {}

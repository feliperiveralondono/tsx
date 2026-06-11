package com.tusistema.gateway.model;

public record TenantMapping(
    String subdomain,
    String tenantId,
    String schemaName,
    boolean active
) {}

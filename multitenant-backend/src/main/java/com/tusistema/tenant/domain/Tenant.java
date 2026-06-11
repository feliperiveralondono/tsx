package com.tusistema.tenant.domain;

public record Tenant(
    Long id,
    String nombre,
    Slug slug,
    String pais,
    String idioma,
    String moneda,
    String zonaHoraria,
    String logoUrl,
    TenantStatus status,
    Long storageUsedBytes,
    Long storageQuotaBytes
) {

    public enum TenantStatus {
        CREATING, ACTIVE, FAILED
    }

    public String schemaName() {
        return "tenant_" + slug.value();
    }
}

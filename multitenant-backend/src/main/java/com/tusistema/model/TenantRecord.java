package com.tusistema.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Column;
import org.springframework.data.relational.core.mapping.Table;

@Table("tenants")
public record TenantRecord(
    @Id
    Long id,
    @Column("tenant_id")
    String tenantId,
    String schema,
    TenantStatus status,
    String healthCheckUrl,
    String slug,
    String nombre,
    String pais,
    String idioma,
    String moneda,
    @Column("zona_horaria")
    String zonaHoraria,
    @Column("logo_url")
    String logoUrl,
    @Column("tipo_documento")
    String tipoDocumento,
    @Column("numero_documento")
    String numeroDocumento,
    @Column("storage_used_bytes")
    Long storageUsedBytes,
    @Column("storage_quota_bytes")
    Long storageQuotaBytes,
    @Column("email_sent_count")
    Integer emailSentCount,
    @Column("email_quota")
    Integer emailQuota
) {}

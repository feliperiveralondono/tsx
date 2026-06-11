package com.tusistema.model;

import jakarta.annotation.Nullable;
import jakarta.validation.constraints.NotBlank;

public record TenantDTO(
    @NotBlank String tenantId,
    @NotBlank String schema,
    String healthCheckUrl,
    @Nullable String slug,
    @Nullable String nombre,
    @Nullable String pais,
    @Nullable String idioma,
    @Nullable String moneda,
    @Nullable String zonaHoraria,
    @Nullable String tipoDocumento,
    @Nullable String numeroDocumento
) {}

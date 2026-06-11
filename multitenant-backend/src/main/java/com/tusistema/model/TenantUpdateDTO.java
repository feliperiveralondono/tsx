package com.tusistema.model;

import jakarta.annotation.Nullable;

public record TenantUpdateDTO(
    @Nullable String nombre,
    @Nullable String pais,
    @Nullable String idioma,
    @Nullable String moneda,
    @Nullable String zonaHoraria,
    @Nullable String healthCheckUrl,
    @Nullable String tipoDocumento,
    @Nullable String numeroDocumento,
    @Nullable String logoUrl
) {}

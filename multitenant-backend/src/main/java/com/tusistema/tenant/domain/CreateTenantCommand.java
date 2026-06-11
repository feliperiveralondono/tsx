package com.tusistema.tenant.domain;

import jakarta.annotation.Nullable;

public record CreateTenantCommand(
    String nombre,
    String slug,
    String pais,
    @Nullable String idioma,
    @Nullable String moneda,
    @Nullable String zonaHoraria
) {}

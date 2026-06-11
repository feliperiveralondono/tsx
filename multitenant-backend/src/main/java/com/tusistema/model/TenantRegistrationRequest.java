package com.tusistema.model;

import jakarta.annotation.Nullable;
import jakarta.validation.constraints.NotBlank;

public record TenantRegistrationRequest(
    @NotBlank String nombre,
    @NotBlank String slug,
    String logoUrl,
    @NotBlank String pais,
    @Nullable String moneda,
    @Nullable String zonaHoraria
) {}

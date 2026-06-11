package com.tusistema.model;

import jakarta.validation.constraints.NotBlank;

public record AuthRequest(
    @NotBlank String username,
    @NotBlank String password,
    @NotBlank String tenantAlias
) {}

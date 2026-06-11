package com.tusistema.project.infrastructure.web.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record CreateTimeEntryRequest(
    @NotNull @Min(1) Integer timeSpentMinutes,
    String comment
) {}

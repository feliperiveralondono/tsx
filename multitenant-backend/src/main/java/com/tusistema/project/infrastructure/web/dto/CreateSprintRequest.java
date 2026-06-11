package com.tusistema.project.infrastructure.web.dto;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record CreateSprintRequest(
    @NotBlank String name,
    @Size(max = 300) String goal,
    @NotNull LocalDate startDate,
    @NotNull @Future LocalDate endDate
) {}

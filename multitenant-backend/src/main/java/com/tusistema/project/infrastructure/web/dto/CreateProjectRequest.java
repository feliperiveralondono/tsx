package com.tusistema.project.infrastructure.web.dto;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record CreateProjectRequest(
    @NotBlank String name,
    @Size(max = 500) String description,
    @Pattern(regexp = "PRIVATE|INTERNAL|PUBLIC") String visibility,
    LocalDate startDate,
    @Future LocalDate dueDate
) {}

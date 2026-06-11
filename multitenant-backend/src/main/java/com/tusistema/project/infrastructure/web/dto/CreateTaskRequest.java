package com.tusistema.project.infrastructure.web.dto;

import com.tusistema.project.domain.model.enums.TaskType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record CreateTaskRequest(
    UUID projectId,
    UUID sprintId,
    UUID parentTaskId,
    @NotBlank String title,
    @Size(max = 2000) String description,
    @Pattern(regexp = "LOW|MEDIUM|HIGH|CRITICAL") String priority,
    @NotNull TaskType taskType,
    @Min(0) @Max(100) Integer storyPoints,
    String estimationType,
    @Min(0) java.math.BigDecimal estimatedHours,
    LocalDate startDate,
    LocalDate dueDate,
    @Size(max = 10) List<@NotBlank String> labels
) {}

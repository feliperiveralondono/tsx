package com.tusistema.project.infrastructure.web.dto;

import java.time.LocalDate;
import java.util.List;

public record UpdateTaskRequest(
    String title,
    String description,
    String priority,
    Integer storyPoints,
    String estimationType,
    java.math.BigDecimal estimatedHours,
    LocalDate startDate,
    LocalDate dueDate,
    List<String> labels,
    boolean clearStartDate,
    boolean clearDueDate
) {}

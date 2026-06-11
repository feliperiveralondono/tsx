package com.tusistema.project.infrastructure.web.dto;

import jakarta.validation.constraints.NotBlank;

public record AssignTaskRequest(@NotBlank String assigneeId) {}

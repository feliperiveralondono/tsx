package com.tusistema.project.infrastructure.web.dto;

import com.tusistema.project.domain.model.enums.TaskStatus;
import jakarta.validation.constraints.NotNull;

public record TaskStatusChangeRequest(@NotNull TaskStatus newStatus) {}

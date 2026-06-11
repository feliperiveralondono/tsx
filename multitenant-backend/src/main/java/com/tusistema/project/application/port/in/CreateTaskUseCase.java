package com.tusistema.project.application.port.in;

import com.tusistema.project.domain.model.ProjectTask;
import com.tusistema.project.domain.model.enums.TaskType;
import reactor.core.publisher.Mono;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface CreateTaskUseCase {

    record CreateTaskCommand(
        UUID projectId,
        UUID sprintId,
        UUID parentTaskId,
        String title,
        String description,
        String priority,
        TaskType taskType,
        Integer storyPoints,
        String estimationType,
        java.math.BigDecimal estimatedHours,
        LocalDate startDate,
        LocalDate dueDate,
        List<String> labels
    ) {}

    Mono<ProjectTask> createTask(CreateTaskCommand command);
}

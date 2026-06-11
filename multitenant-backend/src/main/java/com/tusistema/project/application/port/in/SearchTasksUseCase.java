package com.tusistema.project.application.port.in;

import com.tusistema.project.domain.model.ProjectTask;
import com.tusistema.project.domain.model.enums.TaskStatus;
import com.tusistema.project.domain.model.enums.TaskType;
import org.springframework.data.domain.Pageable;
import reactor.core.publisher.Flux;

import java.util.UUID;

public interface SearchTasksUseCase {

    record TaskSearchCriteria(
        UUID projectId,
        UUID sprintId,
        TaskStatus status,
        String assigneeId,
        String priority,
        TaskType taskType,
        String label
    ) {}

    Flux<ProjectTask> search(TaskSearchCriteria criteria, Pageable pageable);
}

package com.tusistema.project.application.port.in;

import com.tusistema.project.domain.model.ProjectTask;
import com.tusistema.project.domain.model.enums.TaskStatus;
import reactor.core.publisher.Mono;

import java.util.UUID;

public interface MoveTaskUseCase {

    Mono<ProjectTask> moveTask(UUID taskId, TaskStatus newStatus);
}

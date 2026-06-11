package com.tusistema.project.application.port.in;

import com.tusistema.project.domain.model.ProjectTask;
import reactor.core.publisher.Mono;

import java.util.UUID;

public interface MoveTaskToSprintUseCase {

    Mono<ProjectTask> moveTaskToSprint(UUID taskId, UUID sprintId);
}

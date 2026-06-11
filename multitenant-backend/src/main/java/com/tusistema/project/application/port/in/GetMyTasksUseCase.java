package com.tusistema.project.application.port.in;

import com.tusistema.project.domain.model.ProjectTask;
import reactor.core.publisher.Flux;

public interface GetMyTasksUseCase {

    Flux<ProjectTask> getMyTasks();
}

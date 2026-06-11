package com.tusistema.project.application.port.in;

import com.tusistema.project.domain.model.Sprint;
import reactor.core.publisher.Mono;

import java.util.UUID;

public interface CompleteSprintUseCase {

    record CompleteSprintCommand(UUID sprintId, UUID targetSprintId) {}

    Mono<Sprint> completeSprint(CompleteSprintCommand command);
}

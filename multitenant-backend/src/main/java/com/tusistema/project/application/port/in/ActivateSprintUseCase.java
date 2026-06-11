package com.tusistema.project.application.port.in;

import com.tusistema.project.domain.model.Sprint;
import reactor.core.publisher.Mono;

import java.util.UUID;

public interface ActivateSprintUseCase {

    Mono<Sprint> activateSprint(UUID sprintId);
}

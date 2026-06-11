package com.tusistema.project.application.port.in;

import reactor.core.publisher.Mono;

import java.util.UUID;

public interface DeleteSprintUseCase {

    Mono<Void> deleteSprint(UUID sprintId, String tenantId);
}

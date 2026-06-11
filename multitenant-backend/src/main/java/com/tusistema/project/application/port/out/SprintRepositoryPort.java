package com.tusistema.project.application.port.out;

import com.tusistema.project.domain.model.Sprint;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.UUID;

public interface SprintRepositoryPort {

    Mono<Sprint> save(Sprint sprint);

    Mono<Sprint> findByIdAndTenantId(UUID id, String tenantId);

    Flux<Sprint> findAllByProjectIdAndTenantId(UUID projectId, String tenantId);

    Mono<Boolean> existsActiveSprintByProjectId(UUID projectId, String tenantId);

    Mono<Sprint> findActiveSprintByProjectId(UUID projectId, String tenantId);

    Mono<Void> deleteById(UUID id);
}

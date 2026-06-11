package com.tusistema.project.application.port.out;

import com.tusistema.project.domain.model.ProjectTask;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import org.springframework.data.domain.Pageable;
import java.util.UUID;

public interface ProjectTaskRepositoryPort {

    Mono<ProjectTask> save(ProjectTask task);

    Mono<ProjectTask> findByIdAndTenantId(UUID id, String tenantId);

    Flux<ProjectTask> findAllBySprintIdAndTenantId(UUID sprintId, String tenantId);

    Flux<ProjectTask> findAllByTenantId(String tenantId);

    Flux<ProjectTask> findLooseTasksByTenantId(String tenantId, Pageable pageable);

    Flux<ProjectTask> findByAssigneeIdAndTenantId(String assigneeId, String tenantId);

    Mono<Long> countByTaskIdAndTenantId(UUID taskId, String tenantId);

    Mono<Long> countBySprintIdAndTenantId(UUID sprintId, String tenantId);

    Mono<Void> softDeleteByIdAndTenantId(UUID id, String tenantId);

    Mono<Void> clearSprintId(UUID taskId, String tenantId);
}

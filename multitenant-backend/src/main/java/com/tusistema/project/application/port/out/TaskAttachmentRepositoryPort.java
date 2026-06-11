package com.tusistema.project.application.port.out;

import com.tusistema.project.domain.model.TaskAttachment;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.UUID;

public interface TaskAttachmentRepositoryPort {

    Mono<TaskAttachment> save(TaskAttachment attachment);

    Mono<TaskAttachment> findByIdAndTenantId(UUID id, String tenantId);

    Flux<TaskAttachment> findActiveByTaskId(UUID taskId);

    Mono<Long> countActiveByTaskId(UUID taskId);

    Mono<TaskAttachment> softDelete(UUID id, String tenantId);
}

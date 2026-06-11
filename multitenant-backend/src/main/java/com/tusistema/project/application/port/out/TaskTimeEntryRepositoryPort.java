package com.tusistema.project.application.port.out;

import com.tusistema.project.domain.model.TaskTimeEntry;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.UUID;

public interface TaskTimeEntryRepositoryPort {

    Mono<TaskTimeEntry> save(TaskTimeEntry entry);

    Flux<TaskTimeEntry> findByTaskIdAndTenantId(UUID taskId, String tenantId);
}

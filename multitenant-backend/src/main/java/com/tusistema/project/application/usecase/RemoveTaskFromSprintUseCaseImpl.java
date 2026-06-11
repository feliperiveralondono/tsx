package com.tusistema.project.application.usecase;

import com.tusistema.project.application.port.in.RemoveTaskFromSprintUseCase;
import com.tusistema.project.application.port.out.ProjectTaskRepositoryPort;
import com.tusistema.project.application.port.out.TenantSubscriptionPort;
import com.tusistema.project.domain.exception.TaskNotFoundException;
import com.tusistema.project.domain.exception.TenantContextMissingException;
import com.tusistema.project.domain.exception.TenantModuleDisabledException;
import com.tusistema.project.domain.model.ProjectTask;
import com.tusistema.project.infrastructure.security.ReactiveTenantContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import reactor.core.publisher.Mono;

import java.util.UUID;

@Service
public class RemoveTaskFromSprintUseCaseImpl implements RemoveTaskFromSprintUseCase {

    private final ReactiveTenantContextHolder tenantContextHolder;
    private final TenantSubscriptionPort subscriptionPort;
    private final ProjectTaskRepositoryPort taskRepository;

    public RemoveTaskFromSprintUseCaseImpl(ReactiveTenantContextHolder tenantContextHolder,
                                           TenantSubscriptionPort subscriptionPort,
                                           ProjectTaskRepositoryPort taskRepository) {
        this.tenantContextHolder = tenantContextHolder;
        this.subscriptionPort = subscriptionPort;
        this.taskRepository = taskRepository;
    }

    @Override
    @Transactional
    public Mono<ProjectTask> removeTaskFromSprint(UUID taskId) {
        return tenantContextHolder.getTenantId()
            .flatMap(tenantId ->
                subscriptionPort.isProjectModuleEnabled(tenantId)
                    .flatMap(enabled -> {
                        if (!enabled) {
                            return Mono.error(new TenantModuleDisabledException(tenantId));
                        }
                        return taskRepository.findByIdAndTenantId(taskId, tenantId)
                            .switchIfEmpty(Mono.error(new TaskNotFoundException(taskId, tenantId)))
                            .flatMap(task -> taskRepository.clearSprintId(taskId, tenantId)
                                .thenReturn(task.removeFromSprint()));
                    })
            )
            .switchIfEmpty(Mono.error(new TenantContextMissingException()));
    }
}

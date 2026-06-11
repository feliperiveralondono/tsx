package com.tusistema.project.application.usecase;

import com.tusistema.project.application.port.in.MoveTaskToSprintUseCase;
import com.tusistema.project.application.port.out.ProjectTaskRepositoryPort;
import com.tusistema.project.application.port.out.SprintRepositoryPort;
import com.tusistema.project.application.port.out.TenantSubscriptionPort;
import com.tusistema.project.domain.exception.SprintNotFoundException;
import com.tusistema.project.domain.exception.TaskNotFoundException;
import com.tusistema.project.domain.exception.TenantContextMissingException;
import com.tusistema.project.domain.exception.TenantModuleDisabledException;
import com.tusistema.project.domain.model.ProjectTask;
import com.tusistema.project.domain.model.Sprint;
import com.tusistema.project.infrastructure.security.ReactiveTenantContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import reactor.core.publisher.Mono;

import java.util.UUID;

@Service
public class MoveTaskToSprintUseCaseImpl implements MoveTaskToSprintUseCase {

    private final ReactiveTenantContextHolder tenantContextHolder;
    private final TenantSubscriptionPort subscriptionPort;
    private final SprintRepositoryPort sprintRepository;
    private final ProjectTaskRepositoryPort taskRepository;

    public MoveTaskToSprintUseCaseImpl(ReactiveTenantContextHolder tenantContextHolder,
                                       TenantSubscriptionPort subscriptionPort,
                                       SprintRepositoryPort sprintRepository,
                                       ProjectTaskRepositoryPort taskRepository) {
        this.tenantContextHolder = tenantContextHolder;
        this.subscriptionPort = subscriptionPort;
        this.sprintRepository = sprintRepository;
        this.taskRepository = taskRepository;
    }

    @Override
    @Transactional
    public Mono<ProjectTask> moveTaskToSprint(UUID taskId, UUID sprintId) {
        return tenantContextHolder.getTenantId()
            .flatMap(tenantId ->
                subscriptionPort.isProjectModuleEnabled(tenantId)
                    .flatMap(enabled -> {
                        if (!enabled) {
                            return Mono.error(new TenantModuleDisabledException(tenantId));
                        }
                        Mono<com.tusistema.project.domain.model.ProjectTask> taskMono =
                            taskRepository.findByIdAndTenantId(taskId, tenantId)
                                .switchIfEmpty(Mono.error(new TaskNotFoundException(taskId, tenantId)));
                        Mono<com.tusistema.project.domain.model.Sprint> sprintMono =
                            sprintRepository.findByIdAndTenantId(sprintId, tenantId)
                                .switchIfEmpty(Mono.error(new SprintNotFoundException(sprintId, tenantId)));
                        return taskMono.zipWith(sprintMono)
                            .flatMap(tuple -> {
                                var task = tuple.getT1();
                                var sprint = tuple.getT2();
                                if (!sprint.projectId().equals(task.projectId())) {
                                    return Mono.error(new IllegalStateException("Sprint no pertenece al proyecto"));
                                }
                                return taskRepository.save(task.moveToSprint(sprintId));
                            });
                    })
            )
            .switchIfEmpty(Mono.error(new TenantContextMissingException()));
    }
}

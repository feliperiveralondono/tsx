package com.tusistema.project.application.usecase;

import com.tusistema.project.application.port.in.CompleteSprintUseCase;
import com.tusistema.project.application.port.out.ProjectTaskRepositoryPort;
import com.tusistema.project.application.port.out.SprintRepositoryPort;
import com.tusistema.project.application.port.out.TenantSubscriptionPort;
import com.tusistema.project.domain.exception.SprintNotFoundException;
import com.tusistema.project.domain.exception.TenantContextMissingException;
import com.tusistema.project.domain.exception.TenantModuleDisabledException;
import com.tusistema.project.domain.model.ProjectTask;
import com.tusistema.project.domain.model.Sprint;
import com.tusistema.project.domain.model.enums.SprintStatus;
import com.tusistema.project.domain.model.enums.TaskStatus;
import com.tusistema.project.infrastructure.security.ReactiveTenantContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.UUID;

@Service
public class CompleteSprintUseCaseImpl implements CompleteSprintUseCase {

    private final ReactiveTenantContextHolder tenantContextHolder;
    private final TenantSubscriptionPort subscriptionPort;
    private final SprintRepositoryPort sprintRepository;
    private final ProjectTaskRepositoryPort taskRepository;

    public CompleteSprintUseCaseImpl(ReactiveTenantContextHolder tenantContextHolder,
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
    public Mono<Sprint> completeSprint(CompleteSprintCommand command) {
        return tenantContextHolder.getTenantId()
            .flatMap(tenantId ->
                subscriptionPort.isProjectModuleEnabled(tenantId)
                    .flatMap(enabled -> {
                        if (!enabled) {
                            return Mono.error(new TenantModuleDisabledException(tenantId));
                        }
                        return sprintRepository.findByIdAndTenantId(command.sprintId(), tenantId)
                            .switchIfEmpty(Mono.error(new SprintNotFoundException(command.sprintId(), tenantId)))
                            .flatMap(sprint -> {
                                if (sprint.status() != SprintStatus.ACTIVE) {
                                    return Mono.error(new IllegalStateException("Sprint " + command.sprintId() + " is not ACTIVE"));
                                }
                                return taskRepository.findAllBySprintIdAndTenantId(command.sprintId(), tenantId)
                                    .collectList()
                                    .flatMap(tasks -> {
                                        List<ProjectTask> completed = tasks.stream()
                                            .filter(t -> t.status() == TaskStatus.DONE || t.status() == TaskStatus.CANCELLED)
                                            .toList();
                                        List<ProjectTask> incomplete = tasks.stream()
                                            .filter(t -> t.status() != TaskStatus.DONE && t.status() != TaskStatus.CANCELLED)
                                            .toList();
                                        int velocity = completed.stream()
                                            .filter(t -> t.status() == TaskStatus.DONE)
                                            .mapToInt(t -> t.storyPoints() != null ? t.storyPoints() : 0)
                                            .sum();
                                        Flux<ProjectTask> movedTasks = Flux.fromIterable(incomplete)
                                            .flatMap(task -> {
                                                ProjectTask updated = command.targetSprintId() != null
                                                    ? task.moveToSprint(command.targetSprintId())
                                                    : task.removeFromSprint();
                                                return taskRepository.save(updated);
                                            });
                                        return movedTasks.then(Mono.defer(() ->
                                            sprintRepository.save(sprint.complete(velocity))
                                        ));
                                    });
                            });
                    })
            )
            .switchIfEmpty(Mono.error(new TenantContextMissingException()));
    }
}

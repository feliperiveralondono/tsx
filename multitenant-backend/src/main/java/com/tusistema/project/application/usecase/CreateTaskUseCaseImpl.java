package com.tusistema.project.application.usecase;

import com.tusistema.project.application.port.in.CreateTaskUseCase;
import com.tusistema.project.application.port.out.ProjectMemberRepositoryPort;
import com.tusistema.project.application.port.out.ProjectTaskRepositoryPort;
import com.tusistema.project.application.port.out.SprintRepositoryPort;
import com.tusistema.project.application.port.out.TenantSubscriptionPort;
import com.tusistema.project.application.port.out.TenantUserValidationPort;
import com.tusistema.project.domain.exception.InsufficientProjectPermissionException;
import com.tusistema.project.domain.exception.TenantContextMissingException;
import com.tusistema.project.domain.exception.TenantModuleDisabledException;
import com.tusistema.project.domain.model.ProjectTask;
import com.tusistema.project.domain.model.enums.ProjectRole;
import com.tusistema.project.domain.model.enums.TaskStatus;
import com.tusistema.project.domain.policy.ProjectPermissionPolicy;
import com.tusistema.project.infrastructure.security.ReactiveTenantContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import reactor.core.publisher.Mono;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class CreateTaskUseCaseImpl implements CreateTaskUseCase {

    private final ReactiveTenantContextHolder tenantContextHolder;
    private final TenantSubscriptionPort subscriptionPort;
    private final TenantUserValidationPort userValidationPort;
    private final ProjectMemberRepositoryPort memberRepository;
    private final SprintRepositoryPort sprintRepository;
    private final ProjectTaskRepositoryPort taskRepository;

    public CreateTaskUseCaseImpl(ReactiveTenantContextHolder tenantContextHolder,
                                 TenantSubscriptionPort subscriptionPort,
                                 TenantUserValidationPort userValidationPort,
                                 ProjectMemberRepositoryPort memberRepository,
                                 SprintRepositoryPort sprintRepository,
                                 ProjectTaskRepositoryPort taskRepository) {
        this.tenantContextHolder = tenantContextHolder;
        this.subscriptionPort = subscriptionPort;
        this.userValidationPort = userValidationPort;
        this.memberRepository = memberRepository;
        this.sprintRepository = sprintRepository;
        this.taskRepository = taskRepository;
    }

    @Override
    public Mono<ProjectTask> createTask(CreateTaskCommand command) {
        return tenantContextHolder.getTenantId()
            .flatMap(tenantId ->
                tenantContextHolder.getCurrentUserId()
                    .flatMap(userId -> {
                        return subscriptionPort.isProjectModuleEnabled(tenantId)
                            .flatMap(enabled -> {
                                if (!enabled) {
                                    return Mono.error(new TenantModuleDisabledException(tenantId));
                                }
                                return userValidationPort.getGlobalRoleByUserId(userId, tenantId)
                                    .flatMap(globalRole -> {
                                        Mono<ProjectRole> projectRoleMono;
                                        if (command.projectId() != null) {
                                            projectRoleMono = memberRepository.findByProjectIdAndUserId(command.projectId(), userId)
                                                .map(m -> m.projectRole())
                                                .defaultIfEmpty(ProjectRole.VIEWER);
                                        } else {
                                            projectRoleMono = Mono.just(ProjectRole.VIEWER);
                                        }
                                        return projectRoleMono
                                            .flatMap(projectRole -> {
                                                if (!ProjectPermissionPolicy.canCreateTask(globalRole, projectRole, command.projectId() == null)) {
                                                    return Mono.error(new InsufficientProjectPermissionException(userId, "create task"));
                                                }
                                                Mono<Void> sprintCheck = Mono.empty();
                                                if (command.sprintId() != null) {
                                                    sprintCheck = sprintRepository.findByIdAndTenantId(command.sprintId(), tenantId)
                                                        .switchIfEmpty(Mono.error(new IllegalArgumentException("Sprint no encontrado")))
                                                        .flatMap(sprint -> {
                                                            if (!sprint.projectId().equals(command.projectId())) {
                                                                return Mono.error(new IllegalArgumentException("Sprint no pertenece al proyecto"));
                                                            }
                                                            return Mono.empty();
                                                        });
                                                }
                                                return sprintCheck.then(Mono.defer(() -> {
                                                    var now = Instant.now();
                                                    var task = new ProjectTask(
                                                        UUID.randomUUID(),
                                                        tenantId,
                                                        command.projectId(),
                                                        command.sprintId(),
                                                        command.parentTaskId(),
                                                        null,
                                                        userId,
                                                        command.title(),
                                                        command.description() != null ? command.description() : "",
                                                        TaskStatus.BACKLOG,
                                                        command.priority() != null ? command.priority() : "MEDIUM",
                                                        command.taskType() != null ? command.taskType() : com.tusistema.project.domain.model.enums.TaskType.TASK,
                                                        command.storyPoints(),
                                                        command.estimationType(),
                                                        command.estimatedHours(),
                                                        command.startDate(),
                                                        command.dueDate(),
                                                        command.labels() != null ? command.labels() : List.of(),
                                                        null,
                                                        false,
                                                        null,
                                                        now,
                                                        now
                                                    );
                                                    return taskRepository.save(task);
                                                }));
                                            });
                                    });
                            });
                    })
            )
            .switchIfEmpty(Mono.error(new TenantContextMissingException()));
    }
}

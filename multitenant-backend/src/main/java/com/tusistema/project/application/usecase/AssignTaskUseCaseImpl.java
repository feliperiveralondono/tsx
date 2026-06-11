package com.tusistema.project.application.usecase;

import com.tusistema.project.application.port.in.AssignTaskUseCase;
import com.tusistema.project.application.port.out.ProjectMemberRepositoryPort;
import com.tusistema.project.application.port.out.ProjectTaskRepositoryPort;
import com.tusistema.project.application.port.out.TenantSubscriptionPort;
import com.tusistema.project.application.port.out.TenantUserValidationPort;
import com.tusistema.project.domain.exception.InsufficientProjectPermissionException;
import com.tusistema.project.domain.exception.TaskNotFoundException;
import com.tusistema.project.domain.exception.TenantContextMissingException;
import com.tusistema.project.domain.exception.TenantModuleDisabledException;
import com.tusistema.project.domain.model.ProjectTask;
import com.tusistema.project.domain.policy.ProjectPermissionPolicy;
import com.tusistema.project.infrastructure.security.ReactiveTenantContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import reactor.core.publisher.Mono;

import java.util.UUID;

@Service
public class AssignTaskUseCaseImpl implements AssignTaskUseCase {

    private final ReactiveTenantContextHolder tenantContextHolder;
    private final TenantSubscriptionPort subscriptionPort;
    private final TenantUserValidationPort userValidationPort;
    private final ProjectMemberRepositoryPort memberRepository;
    private final ProjectTaskRepositoryPort taskRepository;

    public AssignTaskUseCaseImpl(ReactiveTenantContextHolder tenantContextHolder,
                                 TenantSubscriptionPort subscriptionPort,
                                 TenantUserValidationPort userValidationPort,
                                 ProjectMemberRepositoryPort memberRepository,
                                 ProjectTaskRepositoryPort taskRepository) {
        this.tenantContextHolder = tenantContextHolder;
        this.subscriptionPort = subscriptionPort;
        this.userValidationPort = userValidationPort;
        this.memberRepository = memberRepository;
        this.taskRepository = taskRepository;
    }

    @Override
    @Transactional
    public Mono<ProjectTask> assignTask(UUID taskId, String assigneeId) {
        return tenantContextHolder.getTenantId()
            .flatMap(tenantId ->
                tenantContextHolder.getCurrentUserId()
                    .flatMap(userId ->
                        subscriptionPort.isProjectModuleEnabled(tenantId)
                            .flatMap(enabled -> {
                                if (!enabled) {
                                    return Mono.error(new TenantModuleDisabledException(tenantId));
                                }
                                return taskRepository.findByIdAndTenantId(taskId, tenantId)
                                    .switchIfEmpty(Mono.error(new TaskNotFoundException(taskId, tenantId)))
                                    .flatMap(task ->
                                        userValidationPort.getGlobalRoleByUserId(userId, tenantId)
                                            .flatMap(globalRole -> {
                                                Mono<com.tusistema.project.domain.model.enums.ProjectRole> roleMono;
                                                if (task.projectId() != null) {
                                                    roleMono = memberRepository.findByProjectIdAndUserId(task.projectId(), userId)
                                                        .map(m -> m.projectRole())
                                                        .defaultIfEmpty(com.tusistema.project.domain.model.enums.ProjectRole.VIEWER);
                                                } else {
                                                    roleMono = Mono.just(com.tusistema.project.domain.model.enums.ProjectRole.VIEWER);
                                                }
                                                return roleMono.flatMap(projectRole -> {
                                                    if (!ProjectPermissionPolicy.canAssignTask(globalRole, projectRole)) {
                                                        return Mono.error(new InsufficientProjectPermissionException(userId, "assign task"));
                                                    }
                                                    Mono<Void> memberCheck = Mono.empty();
                                                    if (task.projectId() != null) {
                                                        memberCheck = memberRepository.findByProjectIdAndUserId(task.projectId(), assigneeId)
                                                            .switchIfEmpty(Mono.error(new IllegalStateException("El assignee no es miembro del proyecto")))
                                                            .then();
                                                    }
                                                    return memberCheck.then(Mono.defer(() ->
                                                        taskRepository.save(task.assignTo(assigneeId))
                                                    ));
                                                });
                                            })
                                    );
                            })
                    )
            )
            .switchIfEmpty(Mono.error(new TenantContextMissingException()));
    }
}

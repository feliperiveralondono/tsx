package com.tusistema.project.application.usecase;

import com.tusistema.project.application.port.in.CreateProjectUseCase;
import com.tusistema.project.application.port.out.ProjectMemberRepositoryPort;
import com.tusistema.project.application.port.out.ProjectRepositoryPort;
import com.tusistema.project.application.port.out.TenantSubscriptionPort;
import com.tusistema.project.application.port.out.TenantUserValidationPort;
import com.tusistema.project.domain.exception.InsufficientProjectPermissionException;
import com.tusistema.project.domain.exception.TenantContextMissingException;
import com.tusistema.project.domain.exception.TenantModuleDisabledException;
import com.tusistema.project.domain.model.Project;
import com.tusistema.project.domain.model.ProjectMember;
import com.tusistema.project.domain.model.enums.ProjectRole;
import com.tusistema.project.domain.model.enums.ProjectStatus;
import com.tusistema.project.domain.policy.ProjectPermissionPolicy;
import com.tusistema.project.infrastructure.security.ReactiveTenantContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import reactor.core.publisher.Mono;
import reactor.util.function.Tuples;

import java.time.Instant;
import java.util.UUID;

@Service
public class CreateProjectUseCaseImpl implements CreateProjectUseCase {

    private final ReactiveTenantContextHolder tenantContextHolder;
    private final TenantSubscriptionPort subscriptionPort;
    private final TenantUserValidationPort userValidationPort;
    private final ProjectRepositoryPort projectRepository;
    private final ProjectMemberRepositoryPort memberRepository;

    public CreateProjectUseCaseImpl(ReactiveTenantContextHolder tenantContextHolder,
                                    TenantSubscriptionPort subscriptionPort,
                                    TenantUserValidationPort userValidationPort,
                                    ProjectRepositoryPort projectRepository,
                                    ProjectMemberRepositoryPort memberRepository) {
        this.tenantContextHolder = tenantContextHolder;
        this.subscriptionPort = subscriptionPort;
        this.userValidationPort = userValidationPort;
        this.projectRepository = projectRepository;
        this.memberRepository = memberRepository;
    }

    @Override
    @Transactional
    public Mono<Project> createProject(CreateProjectCommand command) {
        return tenantContextHolder.getTenantId()
            .flatMap(tenantId ->
                subscriptionPort.isProjectModuleEnabled(tenantId)
                    .flatMap(enabled -> {
                        if (!enabled) {
                            return Mono.error(new TenantModuleDisabledException(tenantId));
                        }
                        return tenantContextHolder.getCurrentUserId()
                            .flatMap(userId ->
                                userValidationPort.getGlobalRoleByUserId(userId, tenantId)
                                    .flatMap(role -> {
                                        if (!ProjectPermissionPolicy.canCreateProject(role)) {
                                            return Mono.error(new InsufficientProjectPermissionException(userId, "create project"));
                                        }
                                        return projectRepository.existsByNameAndTenantId(command.name(), tenantId)
                                            .flatMap(exists -> {
                                                if (exists) {
                                                    return Mono.error(new IllegalStateException("Proyecto con ese nombre ya existe"));
                                                }
                                                var now = Instant.now();
                                                var project = new Project(
                                                    UUID.randomUUID(),
                                                    tenantId,
                                                    command.name(),
                                                    command.description(),
                                                    ProjectStatus.PLANNING,
                                                    command.visibility() != null ? command.visibility() : "PRIVATE",
                                                    userId,
                                                    command.startDate(),
                                                    command.dueDate(),
                                                    now,
                                                    now
                                                );
                                                return projectRepository.save(project)
                                                    .flatMap(saved -> {
                                                        var member = new ProjectMember(
                                                            saved.id(),
                                                            userId,
                                                            tenantId,
                                                            ProjectRole.PM,
                                                            now
                                                        );
                                                        return memberRepository.save(member).thenReturn(saved);
                                                    });
                                            });
                                    })
                            );
                    })
            )
            .switchIfEmpty(Mono.error(new TenantContextMissingException()));
    }
}

package com.tusistema.project.application.usecase;

import com.tusistema.project.application.port.in.ArchiveProjectUseCase;
import com.tusistema.project.application.port.out.ProjectMemberRepositoryPort;
import com.tusistema.project.application.port.out.ProjectRepositoryPort;
import com.tusistema.project.application.port.out.TenantSubscriptionPort;
import com.tusistema.project.application.port.out.TenantUserValidationPort;
import com.tusistema.project.domain.exception.InsufficientProjectPermissionException;
import com.tusistema.project.domain.exception.ProjectNotFoundException;
import com.tusistema.project.domain.exception.TenantContextMissingException;
import com.tusistema.project.domain.exception.TenantModuleDisabledException;
import com.tusistema.project.domain.model.Project;
import com.tusistema.project.domain.model.enums.GlobalRole;
import com.tusistema.project.domain.policy.ProjectPermissionPolicy;
import com.tusistema.project.infrastructure.security.ReactiveTenantContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import reactor.core.publisher.Mono;

import java.util.UUID;

@Service
public class ArchiveProjectUseCaseImpl implements ArchiveProjectUseCase {

    private final ReactiveTenantContextHolder tenantContextHolder;
    private final TenantSubscriptionPort subscriptionPort;
    private final TenantUserValidationPort userValidationPort;
    private final ProjectRepositoryPort projectRepository;
    private final ProjectMemberRepositoryPort memberRepository;

    public ArchiveProjectUseCaseImpl(ReactiveTenantContextHolder tenantContextHolder,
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
    public Mono<Project> archiveProject(UUID projectId) {
        return tenantContextHolder.getTenantId()
            .flatMap(tenantId ->
                subscriptionPort.isProjectModuleEnabled(tenantId)
                    .flatMap(enabled -> {
                        if (!enabled) {
                            return Mono.error(new TenantModuleDisabledException(tenantId));
                        }
                        return projectRepository.findByIdAndTenantId(projectId, tenantId)
                            .switchIfEmpty(Mono.error(new ProjectNotFoundException(projectId, tenantId)))
                            .flatMap(project ->
                                tenantContextHolder.getCurrentUserId()
                                    .flatMap(userId ->
                                        userValidationPort.getGlobalRoleByUserId(userId, tenantId)
                                            .flatMap(globalRole -> {
                                                if (globalRole == GlobalRole.SUPER_ADMIN || globalRole == GlobalRole.ADMIN_EMPRESA) {
                                                    return archiveAndSave(project);
                                                }
                                                return memberRepository.findByProjectIdAndUserId(projectId, userId)
                                                    .switchIfEmpty(Mono.error(new InsufficientProjectPermissionException(userId, "archive project")))
                                                    .flatMap(member -> {
                                                        if (!ProjectPermissionPolicy.canManageSprints(globalRole, member.projectRole())) {
                                                            return Mono.error(new InsufficientProjectPermissionException(userId, "archive project"));
                                                        }
                                                        if (!userId.equals(project.ownerId())) {
                                                            return Mono.error(new InsufficientProjectPermissionException(userId, "archive project not owned"));
                                                        }
                                                        return archiveAndSave(project);
                                                    });
                                            })
                                    )
                            );
                    })
            )
            .switchIfEmpty(Mono.error(new TenantContextMissingException()));
    }

    private Mono<Project> archiveAndSave(Project project) {
        return projectRepository.save(project.archive());
    }
}

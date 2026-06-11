package com.tusistema.project.application.usecase;

import com.tusistema.project.application.port.in.RemoveMemberUseCase;
import com.tusistema.project.application.port.out.ProjectMemberRepositoryPort;
import com.tusistema.project.application.port.out.TenantSubscriptionPort;
import com.tusistema.project.application.port.out.TenantUserValidationPort;
import com.tusistema.project.domain.exception.InsufficientProjectPermissionException;
import com.tusistema.project.domain.exception.TenantContextMissingException;
import com.tusistema.project.domain.exception.TenantModuleDisabledException;
import com.tusistema.project.domain.model.enums.GlobalRole;
import com.tusistema.project.domain.model.enums.ProjectRole;
import com.tusistema.project.domain.policy.ProjectPermissionPolicy;
import com.tusistema.project.infrastructure.security.ReactiveTenantContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import reactor.core.publisher.Mono;

import java.util.UUID;

@Service
public class RemoveMemberUseCaseImpl implements RemoveMemberUseCase {

    private final ReactiveTenantContextHolder tenantContextHolder;
    private final TenantSubscriptionPort subscriptionPort;
    private final TenantUserValidationPort userValidationPort;
    private final ProjectMemberRepositoryPort memberRepository;

    public RemoveMemberUseCaseImpl(ReactiveTenantContextHolder tenantContextHolder,
                                   TenantSubscriptionPort subscriptionPort,
                                   TenantUserValidationPort userValidationPort,
                                   ProjectMemberRepositoryPort memberRepository) {
        this.tenantContextHolder = tenantContextHolder;
        this.subscriptionPort = subscriptionPort;
        this.userValidationPort = userValidationPort;
        this.memberRepository = memberRepository;
    }

    @Override
    @Transactional
    public Mono<Void> removeMember(UUID projectId, String userId) {
        return tenantContextHolder.getTenantId()
            .flatMap(tenantId ->
                subscriptionPort.isProjectModuleEnabled(tenantId)
                    .flatMap(enabled -> {
                        if (!enabled) {
                            return Mono.error(new TenantModuleDisabledException(tenantId));
                        }
                        return tenantContextHolder.getCurrentUserId()
                            .flatMap(removerId ->
                                userValidationPort.getGlobalRoleByUserId(removerId, tenantId)
                                    .flatMap(globalRole ->
                                        memberRepository.findByProjectIdAndUserId(projectId, removerId)
                                            .defaultIfEmpty(null)
                                            .flatMap(removerMember -> {
                                                var projectRole = removerMember != null ? removerMember.projectRole() : null;
                                                if (!ProjectPermissionPolicy.canManageSprints(globalRole, projectRole)) {
                                                    return Mono.error(new InsufficientProjectPermissionException(removerId, "remove member"));
                                                }
                                                return memberRepository.findByProjectIdAndUserId(projectId, userId)
                                                    .switchIfEmpty(Mono.error(new IllegalStateException("El usuario no es miembro del proyecto")))
                                                    .flatMap(targetMember -> {
                                                        if (targetMember.projectRole() != ProjectRole.PM) {
                                                            return memberRepository.deleteByProjectIdAndUserId(projectId, userId);
                                                        }
                                                        return memberRepository.countPMsByProjectId(projectId)
                                                            .flatMap(count -> {
                                                                if (count <= 1) {
                                                                    return Mono.error(new IllegalStateException("No se puede remover al único PM del proyecto"));
                                                                }
                                                                return memberRepository.deleteByProjectIdAndUserId(projectId, userId);
                                                            });
                                                    });
                                            })
                                    )
                            );
                    })
            )
            .switchIfEmpty(Mono.error(new TenantContextMissingException()));
    }
}

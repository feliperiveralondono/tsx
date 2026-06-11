package com.tusistema.project.application.usecase;

import com.tusistema.project.application.port.in.CreateSprintUseCase;
import com.tusistema.project.application.port.out.ProjectMemberRepositoryPort;
import com.tusistema.project.application.port.out.ProjectRepositoryPort;
import com.tusistema.project.application.port.out.SprintRepositoryPort;
import com.tusistema.project.application.port.out.TenantSubscriptionPort;
import com.tusistema.project.application.port.out.TenantUserValidationPort;
import com.tusistema.project.domain.exception.InsufficientProjectPermissionException;
import com.tusistema.project.domain.exception.ProjectNotFoundException;
import com.tusistema.project.domain.exception.TenantContextMissingException;
import com.tusistema.project.domain.exception.TenantModuleDisabledException;
import com.tusistema.project.domain.model.Sprint;
import com.tusistema.project.domain.model.enums.SprintStatus;
import com.tusistema.project.domain.policy.ProjectPermissionPolicy;
import com.tusistema.project.infrastructure.security.ReactiveTenantContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import reactor.core.publisher.Mono;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

@Service
public class CreateSprintUseCaseImpl implements CreateSprintUseCase {

    private final ReactiveTenantContextHolder tenantContextHolder;
    private final TenantSubscriptionPort subscriptionPort;
    private final TenantUserValidationPort userValidationPort;
    private final ProjectRepositoryPort projectRepository;
    private final SprintRepositoryPort sprintRepository;
    private final ProjectMemberRepositoryPort memberRepository;

    public CreateSprintUseCaseImpl(ReactiveTenantContextHolder tenantContextHolder,
                                   TenantSubscriptionPort subscriptionPort,
                                   TenantUserValidationPort userValidationPort,
                                   ProjectRepositoryPort projectRepository,
                                   SprintRepositoryPort sprintRepository,
                                   ProjectMemberRepositoryPort memberRepository) {
        this.tenantContextHolder = tenantContextHolder;
        this.subscriptionPort = subscriptionPort;
        this.userValidationPort = userValidationPort;
        this.projectRepository = projectRepository;
        this.sprintRepository = sprintRepository;
        this.memberRepository = memberRepository;
    }

    @Override
    @Transactional
    public Mono<Sprint> createSprint(CreateSprintCommand command) {
        return tenantContextHolder.getTenantId()
            .flatMap(tenantId ->
                subscriptionPort.isProjectModuleEnabled(tenantId)
                    .flatMap(enabled -> {
                        if (!enabled) {
                            return Mono.error(new TenantModuleDisabledException(tenantId));
                        }
                        return projectRepository.findByIdAndTenantId(command.projectId(), tenantId)
                            .switchIfEmpty(Mono.error(new ProjectNotFoundException(command.projectId(), tenantId)))
                            .flatMap(project ->
                                tenantContextHolder.getCurrentUserId()
                                    .flatMap(userId ->
                                        userValidationPort.getGlobalRoleByUserId(userId, tenantId)
                                            .flatMap(globalRole ->
                                                memberRepository.findByProjectIdAndUserId(command.projectId(), userId)
                                                    .map(Optional::of)
                                                    .defaultIfEmpty(Optional.empty())
                                                    .flatMap(memberOpt -> {
                                                        var member = memberOpt.orElse(null);
                                                        var projectRole = member != null ? member.projectRole() : null;
                                                        if (!ProjectPermissionPolicy.canManageSprints(globalRole, projectRole)) {
                                                            return Mono.error(new InsufficientProjectPermissionException(userId, "create sprint"));
                                                        }
                                                        var now = Instant.now();
                                                        var sprint = new Sprint(
                                                            UUID.randomUUID(),
                                                            command.projectId(),
                                                            tenantId,
                                                            command.name(),
                                                            command.goal(),
                                                            SprintStatus.PLANNING,
                                                            command.startDate(),
                                                            command.endDate(),
                                                            null,
                                                            now,
                                                            now
                                                        );
                                                        return sprintRepository.save(sprint);
                                                    })
                                            )
                                    )
                            );
                    })
            )
            .switchIfEmpty(Mono.error(new TenantContextMissingException()));
    }
}

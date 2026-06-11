package com.tusistema.project.application.usecase;

import com.tusistema.project.application.port.in.ActivateSprintUseCase;
import com.tusistema.project.application.port.out.SprintRepositoryPort;
import com.tusistema.project.application.port.out.TenantSubscriptionPort;
import com.tusistema.project.domain.exception.ActiveSprintAlreadyExistsException;
import com.tusistema.project.domain.exception.SprintNotFoundException;
import com.tusistema.project.domain.exception.TenantContextMissingException;
import com.tusistema.project.domain.exception.TenantModuleDisabledException;
import com.tusistema.project.domain.model.Sprint;
import com.tusistema.project.infrastructure.security.ReactiveTenantContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import reactor.core.publisher.Mono;

import java.util.UUID;

@Service
public class ActivateSprintUseCaseImpl implements ActivateSprintUseCase {

    private final ReactiveTenantContextHolder tenantContextHolder;
    private final TenantSubscriptionPort subscriptionPort;
    private final SprintRepositoryPort sprintRepository;

    public ActivateSprintUseCaseImpl(ReactiveTenantContextHolder tenantContextHolder,
                                     TenantSubscriptionPort subscriptionPort,
                                     SprintRepositoryPort sprintRepository) {
        this.tenantContextHolder = tenantContextHolder;
        this.subscriptionPort = subscriptionPort;
        this.sprintRepository = sprintRepository;
    }

    @Override
    @Transactional
    public Mono<Sprint> activateSprint(UUID sprintId) {
        return tenantContextHolder.getTenantId()
            .flatMap(tenantId ->
                subscriptionPort.isProjectModuleEnabled(tenantId)
                    .flatMap(enabled -> {
                        if (!enabled) {
                            return Mono.error(new TenantModuleDisabledException(tenantId));
                        }
                        return sprintRepository.findByIdAndTenantId(sprintId, tenantId)
                            .switchIfEmpty(Mono.error(new SprintNotFoundException(sprintId, tenantId)))
                            .flatMap(sprint ->
                                sprintRepository.existsActiveSprintByProjectId(sprint.projectId(), tenantId)
                                    .flatMap(hasActive -> {
                                        if (hasActive) {
                                            return Mono.error(new ActiveSprintAlreadyExistsException(sprint.projectId()));
                                        }
                                        return sprintRepository.save(sprint.activate());
                                    })
                            );
                    })
            )
            .switchIfEmpty(Mono.error(new TenantContextMissingException()));
    }
}

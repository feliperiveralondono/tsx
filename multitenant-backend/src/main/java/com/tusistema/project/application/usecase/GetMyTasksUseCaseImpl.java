package com.tusistema.project.application.usecase;

import com.tusistema.project.application.port.in.GetMyTasksUseCase;
import com.tusistema.project.application.port.out.ProjectTaskRepositoryPort;
import com.tusistema.project.application.port.out.TenantSubscriptionPort;
import com.tusistema.project.domain.exception.TenantContextMissingException;
import com.tusistema.project.domain.exception.TenantModuleDisabledException;
import com.tusistema.project.domain.model.ProjectTask;
import com.tusistema.project.infrastructure.security.ReactiveTenantContextHolder;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.Comparator;

@Service
public class GetMyTasksUseCaseImpl implements GetMyTasksUseCase {

    private final ReactiveTenantContextHolder tenantContextHolder;
    private final TenantSubscriptionPort subscriptionPort;
    private final ProjectTaskRepositoryPort taskRepository;

    public GetMyTasksUseCaseImpl(ReactiveTenantContextHolder tenantContextHolder,
                                  TenantSubscriptionPort subscriptionPort,
                                  ProjectTaskRepositoryPort taskRepository) {
        this.tenantContextHolder = tenantContextHolder;
        this.subscriptionPort = subscriptionPort;
        this.taskRepository = taskRepository;
    }

    @Override
    public Flux<ProjectTask> getMyTasks() {
        return tenantContextHolder.getTenantId()
            .flatMapMany(tenantId ->
                tenantContextHolder.getCurrentUserId()
                    .flatMapMany(userId ->
                        subscriptionPort.isProjectModuleEnabled(tenantId)
                            .flatMapMany(enabled -> {
                                if (!enabled) {
                                    return Flux.error(new TenantModuleDisabledException(tenantId));
                                }
                                Flux<ProjectTask> loose = taskRepository.findLooseTasksByTenantId(tenantId, null);
                                Flux<ProjectTask> assigned = taskRepository.findByAssigneeIdAndTenantId(userId, tenantId);
                                return Flux.merge(loose, assigned)
                                    .distinct(ProjectTask::id)
                                    .sort(Comparator.comparing(ProjectTask::createdAt).reversed());
                            })
                    )
            )
            .switchIfEmpty(Mono.error(new TenantContextMissingException()));
    }
}

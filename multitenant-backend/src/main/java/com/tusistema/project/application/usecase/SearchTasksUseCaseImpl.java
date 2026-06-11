package com.tusistema.project.application.usecase;

import com.tusistema.project.application.port.in.SearchTasksUseCase;
import com.tusistema.project.application.port.out.ProjectTaskRepositoryPort;
import com.tusistema.project.application.port.out.TenantSubscriptionPort;
import com.tusistema.project.domain.exception.TenantContextMissingException;
import com.tusistema.project.domain.exception.TenantModuleDisabledException;
import com.tusistema.project.domain.model.ProjectTask;
import com.tusistema.project.infrastructure.security.ReactiveTenantContextHolder;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@Service
public class SearchTasksUseCaseImpl implements SearchTasksUseCase {

    private final ReactiveTenantContextHolder tenantContextHolder;
    private final TenantSubscriptionPort subscriptionPort;
    private final ProjectTaskRepositoryPort taskRepository;

    public SearchTasksUseCaseImpl(ReactiveTenantContextHolder tenantContextHolder,
                                   TenantSubscriptionPort subscriptionPort,
                                   ProjectTaskRepositoryPort taskRepository) {
        this.tenantContextHolder = tenantContextHolder;
        this.subscriptionPort = subscriptionPort;
        this.taskRepository = taskRepository;
    }

    @Override
    public Flux<ProjectTask> search(TaskSearchCriteria criteria, Pageable pageable) {
        return tenantContextHolder.getTenantId()
            .flatMapMany(tenantId ->
                subscriptionPort.isProjectModuleEnabled(tenantId)
                    .flatMapMany(enabled -> {
                        if (!enabled) {
                            return Flux.error(new TenantModuleDisabledException(tenantId));
                        }
                        return taskRepository.findAllByTenantId(tenantId)
                            .filter(task -> matches(task, criteria));
                    })
            )
            .switchIfEmpty(Mono.error(new TenantContextMissingException()));
    }

    private boolean matches(ProjectTask task, TaskSearchCriteria criteria) {
        if (criteria.projectId() != null && !criteria.projectId().equals(task.projectId())) return false;
        if (criteria.sprintId() != null && !criteria.sprintId().equals(task.sprintId())) return false;
        if (criteria.status() != null && task.status() != criteria.status()) return false;
        if (criteria.assigneeId() != null && !criteria.assigneeId().equals(task.assigneeId())) return false;
        if (criteria.priority() != null && !criteria.priority().equals(task.priority())) return false;
        if (criteria.taskType() != null && task.taskType() != criteria.taskType()) return false;
        if (criteria.label() != null && (task.labels() == null || !task.labels().contains(criteria.label()))) return false;
        return true;
    }
}

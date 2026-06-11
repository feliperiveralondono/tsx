package com.tusistema.project.application.usecase;

import com.tusistema.project.application.port.in.ConvertTicketToUserStoryUseCase;
import com.tusistema.project.application.port.out.ProjectTaskRepositoryPort;
import com.tusistema.project.application.port.out.TenantSubscriptionPort;
import com.tusistema.project.domain.exception.TaskNotFoundException;
import com.tusistema.project.domain.exception.TenantContextMissingException;
import com.tusistema.project.domain.exception.TenantModuleDisabledException;
import com.tusistema.project.domain.model.ProjectTask;
import com.tusistema.project.infrastructure.security.ReactiveTenantContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import reactor.core.publisher.Mono;

@Service
public class ConvertTicketToUserStoryUseCaseImpl implements ConvertTicketToUserStoryUseCase {

    private final ReactiveTenantContextHolder tenantContextHolder;
    private final TenantSubscriptionPort subscriptionPort;
    private final ProjectTaskRepositoryPort taskRepository;

    public ConvertTicketToUserStoryUseCaseImpl(ReactiveTenantContextHolder tenantContextHolder,
                                                TenantSubscriptionPort subscriptionPort,
                                                ProjectTaskRepositoryPort taskRepository) {
        this.tenantContextHolder = tenantContextHolder;
        this.subscriptionPort = subscriptionPort;
        this.taskRepository = taskRepository;
    }

    @Override
    @Transactional
    public Mono<ProjectTask> convertTicket(ConvertTicketCommand command) {
        return tenantContextHolder.getTenantId()
            .flatMap(tenantId ->
                subscriptionPort.isProjectModuleEnabled(tenantId)
                    .flatMap(enabled -> {
                        if (!enabled) {
                            return Mono.error(new TenantModuleDisabledException(tenantId));
                        }
                        return taskRepository.findByIdAndTenantId(command.taskId(), tenantId)
                            .switchIfEmpty(Mono.error(new TaskNotFoundException(command.taskId(), tenantId)))
                            .flatMap(task -> {
                                if (task.externalTicketId() != null) {
                                    return Mono.error(new IllegalStateException("El ticket ya fue convertido"));
                                }
                                var converted = task.convertToUserStory(command.newTitle(), command.newDescription());
                                return taskRepository.save(converted);
                            });
                    })
            )
            .switchIfEmpty(Mono.error(new TenantContextMissingException()));
    }
}

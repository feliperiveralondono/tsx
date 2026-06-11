package com.tusistema.project.application.usecase;

import com.tusistema.project.application.port.in.LogTimeUseCase;
import com.tusistema.project.application.port.out.ProjectTaskRepositoryPort;
import com.tusistema.project.application.port.out.TaskTimeEntryRepositoryPort;
import com.tusistema.project.domain.exception.TaskNotFoundException;
import com.tusistema.project.domain.model.TaskTimeEntry;
import com.tusistema.project.infrastructure.security.ReactiveTenantContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import reactor.core.publisher.Mono;

import java.time.Instant;
import java.util.UUID;

@Service
public class LogTimeUseCaseImpl implements LogTimeUseCase {

    private final ReactiveTenantContextHolder tenantContextHolder;
    private final ProjectTaskRepositoryPort taskRepository;
    private final TaskTimeEntryRepositoryPort timeEntryRepository;

    public LogTimeUseCaseImpl(ReactiveTenantContextHolder tenantContextHolder,
                               ProjectTaskRepositoryPort taskRepository,
                               TaskTimeEntryRepositoryPort timeEntryRepository) {
        this.tenantContextHolder = tenantContextHolder;
        this.taskRepository = taskRepository;
        this.timeEntryRepository = timeEntryRepository;
    }

    @Override
    @Transactional
    public Mono<TaskTimeEntry> logTime(LogTimeCommand command) {
        return tenantContextHolder.getTenantId()
            .flatMap(tenantId ->
                taskRepository.findByIdAndTenantId(command.taskId(), tenantId)
                    .switchIfEmpty(Mono.error(new TaskNotFoundException(command.taskId(), tenantId)))
                    .flatMap(task -> {
                        var entry = new TaskTimeEntry(
                            UUID.randomUUID(),
                            tenantId,
                            command.taskId(),
                            command.userId(),
                            command.comment(),
                            command.timeSpentMinutes(),
                            Instant.now()
                        );
                        return timeEntryRepository.save(entry);
                    })
            );
    }
}

package com.tusistema.project.infrastructure.persistence.adapter;

import com.tusistema.project.application.port.out.TaskTimeEntryRepositoryPort;
import com.tusistema.project.domain.model.TaskTimeEntry;
import com.tusistema.project.infrastructure.persistence.mapper.TaskTimeEntryMapper;
import com.tusistema.project.infrastructure.persistence.repository.SpringDataTaskTimeEntryRepository;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.UUID;

@Component
public class TaskTimeEntryRepositoryAdapter implements TaskTimeEntryRepositoryPort {

    private final SpringDataTaskTimeEntryRepository springRepository;
    private final TaskTimeEntryMapper mapper;

    public TaskTimeEntryRepositoryAdapter(SpringDataTaskTimeEntryRepository springRepository,
                                           TaskTimeEntryMapper mapper) {
        this.springRepository = springRepository;
        this.mapper = mapper;
    }

    @Override
    public Mono<TaskTimeEntry> save(TaskTimeEntry entry) {
        return Mono.just(entry)
            .map(mapper::toEntity)
            .flatMap(springRepository::save)
            .map(mapper::toDomain);
    }

    @Override
    public Flux<TaskTimeEntry> findByTaskIdAndTenantId(UUID taskId, String tenantId) {
        return springRepository.findByTaskIdAndTenantIdOrderByCreatedAtAsc(taskId, tenantId)
            .map(mapper::toDomain);
    }
}

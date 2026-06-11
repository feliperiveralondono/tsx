package com.tusistema.project.infrastructure.persistence.adapter;

import com.tusistema.project.application.port.out.TaskAttachmentRepositoryPort;
import com.tusistema.project.domain.model.TaskAttachment;
import com.tusistema.project.infrastructure.persistence.mapper.TaskAttachmentMapper;
import com.tusistema.project.infrastructure.persistence.repository.SpringDataTaskAttachmentRepository;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.UUID;

@Component
public class TaskAttachmentRepositoryAdapter implements TaskAttachmentRepositoryPort {

    private final SpringDataTaskAttachmentRepository springRepository;
    private final TaskAttachmentMapper mapper;

    public TaskAttachmentRepositoryAdapter(SpringDataTaskAttachmentRepository springRepository,
                                           TaskAttachmentMapper mapper) {
        this.springRepository = springRepository;
        this.mapper = mapper;
    }

    @Override
    public Mono<TaskAttachment> save(TaskAttachment attachment) {
        return Mono.just(attachment)
            .map(mapper::toEntity)
            .flatMap(springRepository::save)
            .map(mapper::toDomain);
    }

    @Override
    public Mono<TaskAttachment> findByIdAndTenantId(UUID id, String tenantId) {
        return springRepository.findByIdAndTenantId(id, tenantId)
            .map(mapper::toDomain);
    }

    @Override
    public Flux<TaskAttachment> findActiveByTaskId(UUID taskId) {
        return springRepository.findAllByTaskIdAndDeletedAtIsNull(taskId)
            .map(mapper::toDomain);
    }

    @Override
    public Mono<Long> countActiveByTaskId(UUID taskId) {
        return springRepository.countByTaskIdAndDeletedAtIsNull(taskId);
    }

    @Override
    public Mono<TaskAttachment> softDelete(UUID id, String tenantId) {
        return springRepository.softDeleteByIdAndTenantId(id, tenantId)
            .then(springRepository.findByIdAndTenantId(id, tenantId)
                .map(mapper::toDomain));
    }
}

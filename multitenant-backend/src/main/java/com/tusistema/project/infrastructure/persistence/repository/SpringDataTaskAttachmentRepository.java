package com.tusistema.project.infrastructure.persistence.repository;

import com.tusistema.project.infrastructure.persistence.entity.TaskAttachmentEntity;
import org.springframework.data.r2dbc.repository.Query;
import org.springframework.data.r2dbc.repository.R2dbcRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.UUID;

@Repository
public interface SpringDataTaskAttachmentRepository extends R2dbcRepository<TaskAttachmentEntity, UUID> {

    Mono<TaskAttachmentEntity> findByIdAndTenantId(UUID id, String tenantId);

    Flux<TaskAttachmentEntity> findAllByTaskIdAndDeletedAtIsNull(UUID taskId);

    Mono<Long> countByTaskIdAndDeletedAtIsNull(UUID taskId);

    @Query("UPDATE task_attachments SET deleted_at = NOW() WHERE id = :id AND tenant_id = :tenantId")
    Mono<Void> softDeleteByIdAndTenantId(UUID id, String tenantId);
}

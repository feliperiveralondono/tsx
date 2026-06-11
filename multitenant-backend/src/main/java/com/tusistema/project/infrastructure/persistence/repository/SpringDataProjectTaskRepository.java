package com.tusistema.project.infrastructure.persistence.repository;

import com.tusistema.project.infrastructure.persistence.entity.ProjectTaskEntity;
import org.springframework.data.r2dbc.repository.Query;
import org.springframework.data.r2dbc.repository.R2dbcRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.UUID;

@Repository
public interface SpringDataProjectTaskRepository extends R2dbcRepository<ProjectTaskEntity, UUID> {

    Mono<ProjectTaskEntity> findByIdAndTenantIdAndDeletedAtIsNull(UUID id, String tenantId);

    Flux<ProjectTaskEntity> findAllByTenantIdAndDeletedAtIsNull(String tenantId);

    Flux<ProjectTaskEntity> findAllBySprintIdAndTenantIdAndDeletedAtIsNull(UUID sprintId, String tenantId);

    Flux<ProjectTaskEntity> findAllByTenantIdAndProjectIdIsNullAndDeletedAtIsNull(String tenantId);

    Flux<ProjectTaskEntity> findAllByAssigneeIdAndTenantIdAndDeletedAtIsNull(String assigneeId, String tenantId);

    @Query("SELECT COUNT(*) FROM project_tasks WHERE id = :taskId AND tenant_id = :tenantId AND deleted_at IS NULL")
    Mono<Long> countByTaskIdAndTenantId(UUID taskId, String tenantId);

    @Query("SELECT COUNT(*) FROM project_tasks WHERE sprint_id = :sprintId AND tenant_id = :tenantId AND deleted_at IS NULL")
    Mono<Long> countBySprintIdAndTenantId(UUID sprintId, String tenantId);

    @Query("UPDATE project_tasks SET deleted_at = NOW() WHERE id = :id AND tenant_id = :tenantId")
    Mono<Void> softDeleteByIdAndTenantId(UUID id, String tenantId);

    @Query("UPDATE project_tasks SET sprint_id = NULL, updated_at = NOW() WHERE id = :taskId AND tenant_id = :tenantId AND deleted_at IS NULL")
    Mono<Void> clearSprintId(UUID taskId, String tenantId);
}

package com.tusistema.project.infrastructure.persistence.repository;

import com.tusistema.project.infrastructure.persistence.entity.SprintEntity;
import org.springframework.data.r2dbc.repository.Query;
import org.springframework.data.r2dbc.repository.R2dbcRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.UUID;

@Repository
public interface SpringDataSprintRepository extends R2dbcRepository<SprintEntity, UUID> {

    Flux<SprintEntity> findAllByProjectIdAndTenantId(UUID projectId, String tenantId);

    @Query("SELECT * FROM sprints WHERE project_id = :projectId AND tenant_id = :tenantId AND status = 'ACTIVE' LIMIT 1")
    Mono<SprintEntity> findActiveByProjectIdAndTenantId(UUID projectId, String tenantId);

    @Query("SELECT COUNT(*) > 0 FROM sprints WHERE project_id = :projectId AND tenant_id = :tenantId AND status = 'ACTIVE'")
    Mono<Boolean> existsActiveByProjectIdAndTenantId(UUID projectId, String tenantId);
}

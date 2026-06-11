package com.tusistema.project.infrastructure.persistence.repository;

import com.tusistema.project.infrastructure.persistence.entity.ProjectEntity;
import org.springframework.data.r2dbc.repository.R2dbcRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.UUID;

@Repository
public interface SpringDataProjectRepository extends R2dbcRepository<ProjectEntity, UUID> {

    Flux<ProjectEntity> findAllByTenantId(String tenantId);

    Mono<Boolean> existsByNameAndTenantId(String name, String tenantId);

    Mono<ProjectEntity> findByIdAndTenantId(UUID id, String tenantId);
}

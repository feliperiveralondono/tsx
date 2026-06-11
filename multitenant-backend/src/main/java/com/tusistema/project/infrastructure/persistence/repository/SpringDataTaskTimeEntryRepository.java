package com.tusistema.project.infrastructure.persistence.repository;

import com.tusistema.project.infrastructure.persistence.entity.TaskTimeEntryEntity;
import org.springframework.data.r2dbc.repository.R2dbcRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;

import java.util.UUID;

@Repository
public interface SpringDataTaskTimeEntryRepository extends R2dbcRepository<TaskTimeEntryEntity, UUID> {

    Flux<TaskTimeEntryEntity> findByTaskIdAndTenantIdOrderByCreatedAtAsc(UUID taskId, String tenantId);
}

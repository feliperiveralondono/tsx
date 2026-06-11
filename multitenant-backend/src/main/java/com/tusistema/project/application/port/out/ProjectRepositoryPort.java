package com.tusistema.project.application.port.out;

import com.tusistema.project.domain.model.Project;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import org.springframework.data.domain.Pageable;
import java.util.UUID;

public interface ProjectRepositoryPort {

    Mono<Project> save(Project project);

    Mono<Project> findByIdAndTenantId(UUID id, String tenantId);

    Flux<Project> findAllByTenantId(String tenantId, Pageable pageable);

    Mono<Boolean> existsByNameAndTenantId(String name, String tenantId);

    Mono<Void> deleteByIdAndTenantId(UUID id, String tenantId);
}

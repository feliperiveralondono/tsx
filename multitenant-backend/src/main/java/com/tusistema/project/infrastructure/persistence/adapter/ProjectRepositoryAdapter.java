package com.tusistema.project.infrastructure.persistence.adapter;

import com.tusistema.project.application.port.out.ProjectRepositoryPort;
import com.tusistema.project.domain.model.Project;
import com.tusistema.project.infrastructure.persistence.mapper.ProjectMapper;
import com.tusistema.project.infrastructure.persistence.repository.SpringDataProjectRepository;
import org.springframework.data.domain.Pageable;
import org.springframework.data.r2dbc.core.R2dbcEntityTemplate;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.UUID;

@Component
public class ProjectRepositoryAdapter implements ProjectRepositoryPort {

    private final SpringDataProjectRepository springRepository;
    private final R2dbcEntityTemplate entityTemplate;
    private final ProjectMapper mapper;

    public ProjectRepositoryAdapter(SpringDataProjectRepository springRepository,
                                    R2dbcEntityTemplate entityTemplate,
                                    ProjectMapper mapper) {
        this.springRepository = springRepository;
        this.entityTemplate = entityTemplate;
        this.mapper = mapper;
    }

    @Override
    public Mono<Project> save(Project project) {
        return springRepository.findByIdAndTenantId(project.id(), project.tenantId())
            .flatMap(existing ->
                Mono.just(project)
                    .map(mapper::toEntity)
                    .flatMap(springRepository::save)
                    .map(mapper::toDomain)
            )
            .switchIfEmpty(
                Mono.just(project)
                    .map(mapper::toEntity)
                    .flatMap(entityTemplate::insert)
                    .map(mapper::toDomain)
            );
    }

    @Override
    public Mono<Project> findByIdAndTenantId(UUID id, String tenantId) {
        return springRepository.findByIdAndTenantId(id, tenantId)
            .map(mapper::toDomain);
    }

    @Override
    public Flux<Project> findAllByTenantId(String tenantId, Pageable pageable) {
        return springRepository.findAllByTenantId(tenantId)
            .map(mapper::toDomain);
    }

    @Override
    public Mono<Boolean> existsByNameAndTenantId(String name, String tenantId) {
        return springRepository.existsByNameAndTenantId(name, tenantId);
    }

    @Override
    public Mono<Void> deleteByIdAndTenantId(UUID id, String tenantId) {
        return springRepository.deleteById(id);
    }
}

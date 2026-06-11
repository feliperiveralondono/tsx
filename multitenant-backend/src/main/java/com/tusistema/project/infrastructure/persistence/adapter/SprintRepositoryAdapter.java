package com.tusistema.project.infrastructure.persistence.adapter;

import com.tusistema.project.application.port.out.SprintRepositoryPort;
import com.tusistema.project.domain.model.Sprint;
import com.tusistema.project.infrastructure.persistence.mapper.SprintMapper;
import com.tusistema.project.infrastructure.persistence.repository.SpringDataSprintRepository;
import org.springframework.data.r2dbc.core.R2dbcEntityTemplate;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.UUID;

@Component
public class SprintRepositoryAdapter implements SprintRepositoryPort {

    private final SpringDataSprintRepository springRepository;
    private final R2dbcEntityTemplate entityTemplate;
    private final SprintMapper mapper;

    public SprintRepositoryAdapter(SpringDataSprintRepository springRepository,
                                   R2dbcEntityTemplate entityTemplate,
                                   SprintMapper mapper) {
        this.springRepository = springRepository;
        this.entityTemplate = entityTemplate;
        this.mapper = mapper;
    }

    @Override
    public Mono<Sprint> save(Sprint sprint) {
        return springRepository.findById(sprint.id())
            .flatMap(existing ->
                Mono.just(sprint)
                    .map(mapper::toEntity)
                    .flatMap(springRepository::save)
                    .map(mapper::toDomain)
            )
            .switchIfEmpty(
                Mono.just(sprint)
                    .map(mapper::toEntity)
                    .flatMap(entityTemplate::insert)
                    .map(mapper::toDomain)
            );
    }

    @Override
    public Mono<Sprint> findByIdAndTenantId(UUID id, String tenantId) {
        return springRepository.findById(id)
            .map(mapper::toDomain);
    }

    @Override
    public Flux<Sprint> findAllByProjectIdAndTenantId(UUID projectId, String tenantId) {
        return springRepository.findAllByProjectIdAndTenantId(projectId, tenantId)
            .map(mapper::toDomain);
    }

    @Override
    public Mono<Boolean> existsActiveSprintByProjectId(UUID projectId, String tenantId) {
        return springRepository.existsActiveByProjectIdAndTenantId(projectId, tenantId);
    }

    @Override
    public Mono<Sprint> findActiveSprintByProjectId(UUID projectId, String tenantId) {
        return springRepository.findActiveByProjectIdAndTenantId(projectId, tenantId)
            .map(mapper::toDomain);
    }

    @Override
    public Mono<Void> deleteById(UUID id) {
        return springRepository.deleteById(id);
    }
}

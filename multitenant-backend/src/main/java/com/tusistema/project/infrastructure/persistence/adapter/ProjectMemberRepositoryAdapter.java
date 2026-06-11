package com.tusistema.project.infrastructure.persistence.adapter;

import com.tusistema.project.application.port.out.ProjectMemberRepositoryPort;
import com.tusistema.project.domain.model.ProjectMember;
import com.tusistema.project.infrastructure.persistence.mapper.ProjectMemberMapper;
import com.tusistema.project.infrastructure.persistence.repository.SpringDataProjectMemberRepository;
import org.springframework.data.r2dbc.core.R2dbcEntityTemplate;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.UUID;

@Component
public class ProjectMemberRepositoryAdapter implements ProjectMemberRepositoryPort {

    private final SpringDataProjectMemberRepository springRepository;
    private final R2dbcEntityTemplate entityTemplate;
    private final ProjectMemberMapper mapper;

    public ProjectMemberRepositoryAdapter(SpringDataProjectMemberRepository springRepository,
                                          R2dbcEntityTemplate entityTemplate,
                                          ProjectMemberMapper mapper) {
        this.springRepository = springRepository;
        this.entityTemplate = entityTemplate;
        this.mapper = mapper;
    }

    @Override
    public Mono<ProjectMember> save(ProjectMember member) {
        return springRepository.findByProjectIdAndUserId(member.projectId(), member.userId())
            .flatMap(existing ->
                Mono.just(member)
                    .map(mapper::toEntity)
                    .flatMap(springRepository::save)
                    .map(mapper::toDomain)
            )
            .switchIfEmpty(
                Mono.just(member)
                    .map(mapper::toEntity)
                    .flatMap(entityTemplate::insert)
                    .map(mapper::toDomain)
            );
    }

    @Override
    public Mono<ProjectMember> findByProjectIdAndUserId(UUID projectId, String userId) {
        return springRepository.findByProjectIdAndUserId(projectId, userId)
            .map(mapper::toDomain);
    }

    @Override
    public Flux<ProjectMember> findAllByProjectId(UUID projectId) {
        return springRepository.findAllByProjectId(projectId)
            .map(mapper::toDomain);
    }

    @Override
    public Mono<Void> deleteByProjectIdAndUserId(UUID projectId, String userId) {
        return springRepository.deleteByProjectIdAndUserId(projectId, userId);
    }

    @Override
    public Mono<Long> countPMsByProjectId(UUID projectId) {
        return springRepository.countPMsByProjectId(projectId);
    }
}

package com.tusistema.project.application.port.out;

import com.tusistema.project.domain.model.ProjectMember;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.UUID;

public interface ProjectMemberRepositoryPort {

    Mono<ProjectMember> save(ProjectMember member);

    Mono<ProjectMember> findByProjectIdAndUserId(UUID projectId, String userId);

    Flux<ProjectMember> findAllByProjectId(UUID projectId);

    Mono<Void> deleteByProjectIdAndUserId(UUID projectId, String userId);

    Mono<Long> countPMsByProjectId(UUID projectId);
}

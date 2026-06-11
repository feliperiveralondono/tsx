package com.tusistema.project.infrastructure.persistence.repository;

import com.tusistema.project.infrastructure.persistence.entity.ProjectMemberEntity;
import org.springframework.data.r2dbc.repository.Query;
import org.springframework.data.r2dbc.repository.R2dbcRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.UUID;

@Repository
public interface SpringDataProjectMemberRepository extends R2dbcRepository<ProjectMemberEntity, String> {

    Mono<ProjectMemberEntity> findByProjectIdAndUserId(UUID projectId, String userId);

    Flux<ProjectMemberEntity> findAllByProjectId(UUID projectId);

    @Query("DELETE FROM project_members WHERE project_id = :projectId AND user_id = :userId")
    Mono<Void> deleteByProjectIdAndUserId(UUID projectId, String userId);

    @Query("SELECT COUNT(*) FROM project_members WHERE project_id = :projectId AND project_role = 'PM'")
    Mono<Long> countPMsByProjectId(UUID projectId);
}

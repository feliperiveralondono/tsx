package com.tusistema.project.infrastructure.persistence.mapper;

import com.tusistema.project.domain.model.ProjectMember;
import com.tusistema.project.domain.model.enums.ProjectRole;
import com.tusistema.project.infrastructure.persistence.entity.ProjectMemberEntity;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;

@Component
public class ProjectMemberMapper {

    public ProjectMemberEntity toEntity(ProjectMember domain) {
        var entity = new ProjectMemberEntity();
        entity.setId(domain.projectId().toString() + ":" + domain.userId());
        entity.setProjectId(domain.projectId());
        entity.setUserId(domain.userId());
        entity.setTenantId(domain.tenantId());
        entity.setProjectRole(domain.projectRole().name());
        entity.setJoinedAt(toLocalDateTime(domain.joinedAt()));
        return entity;
    }

    public ProjectMember toDomain(ProjectMemberEntity entity) {
        return new ProjectMember(
            entity.getProjectId(),
            entity.getUserId(),
            entity.getTenantId(),
            ProjectRole.valueOf(entity.getProjectRole()),
            toInstant(entity.getJoinedAt())
        );
    }

    private static Instant toInstant(LocalDateTime ldt) {
        return ldt != null ? ldt.toInstant(ZoneOffset.UTC) : null;
    }

    private static LocalDateTime toLocalDateTime(Instant instant) {
        return instant != null ? LocalDateTime.ofInstant(instant, ZoneOffset.UTC) : null;
    }
}

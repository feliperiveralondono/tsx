package com.tusistema.project.infrastructure.persistence.mapper;

import com.tusistema.project.domain.model.Project;
import com.tusistema.project.domain.model.enums.ProjectStatus;
import com.tusistema.project.infrastructure.persistence.entity.ProjectEntity;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;

@Component
public class ProjectMapper {

    public ProjectEntity toEntity(Project domain) {
        var entity = new ProjectEntity();
        entity.setId(domain.id());
        entity.setTenantId(domain.tenantId());
        entity.setName(domain.name());
        entity.setDescription(domain.description());
        entity.setStatus(domain.status().name());
        entity.setVisibility(domain.visibility());
        entity.setOwnerId(domain.ownerId());
        entity.setStartDate(domain.startDate());
        entity.setDueDate(domain.dueDate());
        entity.setCreatedAt(toLocalDateTime(domain.createdAt()));
        entity.setUpdatedAt(toLocalDateTime(domain.updatedAt()));
        return entity;
    }

    public Project toDomain(ProjectEntity entity) {
        return new Project(
            entity.getId(),
            entity.getTenantId(),
            entity.getName(),
            entity.getDescription(),
            ProjectStatus.valueOf(entity.getStatus()),
            entity.getVisibility(),
            entity.getOwnerId(),
            entity.getStartDate(),
            entity.getDueDate(),
            toInstant(entity.getCreatedAt()),
            toInstant(entity.getUpdatedAt())
        );
    }

    private static Instant toInstant(LocalDateTime ldt) {
        return ldt != null ? ldt.toInstant(ZoneOffset.UTC) : null;
    }

    private static LocalDateTime toLocalDateTime(Instant instant) {
        return instant != null ? LocalDateTime.ofInstant(instant, ZoneOffset.UTC) : null;
    }
}

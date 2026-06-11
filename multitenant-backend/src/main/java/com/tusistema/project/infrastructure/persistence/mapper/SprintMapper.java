package com.tusistema.project.infrastructure.persistence.mapper;

import com.tusistema.project.domain.model.Sprint;
import com.tusistema.project.domain.model.enums.SprintStatus;
import com.tusistema.project.infrastructure.persistence.entity.SprintEntity;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;

@Component
public class SprintMapper {

    public SprintEntity toEntity(Sprint domain) {
        var entity = new SprintEntity();
        entity.setId(domain.id());
        entity.setProjectId(domain.projectId());
        entity.setTenantId(domain.tenantId());
        entity.setName(domain.name());
        entity.setGoal(domain.goal());
        entity.setStatus(domain.status().name());
        entity.setStartDate(domain.startDate());
        entity.setEndDate(domain.endDate());
        entity.setVelocity(domain.velocity());
        entity.setCreatedAt(toLocalDateTime(domain.createdAt()));
        entity.setUpdatedAt(toLocalDateTime(domain.updatedAt()));
        return entity;
    }

    public Sprint toDomain(SprintEntity entity) {
        return new Sprint(
            entity.getId(),
            entity.getProjectId(),
            entity.getTenantId(),
            entity.getName(),
            entity.getGoal(),
            SprintStatus.valueOf(entity.getStatus()),
            entity.getStartDate(),
            entity.getEndDate(),
            entity.getVelocity(),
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

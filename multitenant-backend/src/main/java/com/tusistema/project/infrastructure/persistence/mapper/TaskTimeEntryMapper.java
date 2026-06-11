package com.tusistema.project.infrastructure.persistence.mapper;

import com.tusistema.project.domain.model.TaskTimeEntry;
import com.tusistema.project.infrastructure.persistence.entity.TaskTimeEntryEntity;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;

@Component
public class TaskTimeEntryMapper {

    public TaskTimeEntryEntity toEntity(TaskTimeEntry domain) {
        var entity = new TaskTimeEntryEntity();
        entity.setId(domain.id());
        entity.setTenantId(domain.tenantId());
        entity.setTaskId(domain.taskId());
        entity.setUserId(domain.userId());
        entity.setComment(domain.comment());
        entity.setTimeSpentMinutes(domain.timeSpentMinutes());
        entity.setCreatedAt(toLocalDateTime(domain.createdAt()));
        return entity;
    }

    public TaskTimeEntry toDomain(TaskTimeEntryEntity entity) {
        return new TaskTimeEntry(
            entity.getId(),
            entity.getTenantId(),
            entity.getTaskId(),
            entity.getUserId(),
            entity.getComment(),
            entity.getTimeSpentMinutes(),
            toInstant(entity.getCreatedAt())
        );
    }

    private static Instant toInstant(LocalDateTime ldt) {
        return ldt != null ? ldt.toInstant(ZoneOffset.UTC) : null;
    }

    private static LocalDateTime toLocalDateTime(Instant instant) {
        return instant != null ? LocalDateTime.ofInstant(instant, ZoneOffset.UTC) : null;
    }
}

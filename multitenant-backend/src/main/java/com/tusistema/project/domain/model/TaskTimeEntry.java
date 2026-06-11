package com.tusistema.project.domain.model;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

public record TaskTimeEntry(
    UUID id,
    String tenantId,
    UUID taskId,
    String userId,
    String comment,
    Integer timeSpentMinutes,
    Instant createdAt
) {
    public TaskTimeEntry {
        Objects.requireNonNull(id, "id must not be null");
        Objects.requireNonNull(tenantId, "tenantId must not be null");
        Objects.requireNonNull(taskId, "taskId must not be null");
        Objects.requireNonNull(userId, "userId must not be null");
        Objects.requireNonNull(timeSpentMinutes, "timeSpentMinutes must not be null");
        Objects.requireNonNull(createdAt, "createdAt must not be null");
    }
}

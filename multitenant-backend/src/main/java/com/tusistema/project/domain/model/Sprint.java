package com.tusistema.project.domain.model;

import com.tusistema.project.domain.model.enums.SprintStatus;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Objects;
import java.util.UUID;

public record Sprint(
    UUID id,
    UUID projectId,
    String tenantId,
    String name,
    String goal,
    SprintStatus status,
    LocalDate startDate,
    LocalDate endDate,
    Integer velocity,
    Instant createdAt,
    Instant updatedAt
) {

    public Sprint {
        Objects.requireNonNull(id, "id must not be null");
        Objects.requireNonNull(projectId, "projectId must not be null");
        Objects.requireNonNull(tenantId, "tenantId must not be null");
        Objects.requireNonNull(name, "name must not be null");
        Objects.requireNonNull(status, "status must not be null");
        Objects.requireNonNull(createdAt, "createdAt must not be null");
        Objects.requireNonNull(updatedAt, "updatedAt must not be null");
    }

    public Sprint activate() {
        if (!status.canTransitionTo(SprintStatus.ACTIVE)) {
            throw new IllegalStateException("Cannot transition from " + status + " to ACTIVE");
        }
        return new Sprint(id, projectId, tenantId, name, goal, SprintStatus.ACTIVE, startDate, endDate, velocity, createdAt, Instant.now());
    }

    public Sprint complete(Integer velocityAchieved) {
        if (!status.canTransitionTo(SprintStatus.COMPLETED)) {
            throw new IllegalStateException("Cannot transition from " + status + " to COMPLETED");
        }
        return new Sprint(id, projectId, tenantId, name, goal, SprintStatus.COMPLETED, startDate, endDate, velocityAchieved, createdAt, Instant.now());
    }

    public Sprint updateGoal(String goal) {
        return new Sprint(id, projectId, tenantId, name, goal, status, startDate, endDate, velocity, createdAt, Instant.now());
    }
}

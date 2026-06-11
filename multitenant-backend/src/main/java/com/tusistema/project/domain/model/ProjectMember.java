package com.tusistema.project.domain.model;

import com.tusistema.project.domain.model.enums.ProjectRole;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

public record ProjectMember(
    UUID projectId,
    String userId,
    String tenantId,
    ProjectRole projectRole,
    Instant joinedAt
) {

    public ProjectMember {
        Objects.requireNonNull(projectId, "projectId must not be null");
        Objects.requireNonNull(userId, "userId must not be null");
        Objects.requireNonNull(tenantId, "tenantId must not be null");
        Objects.requireNonNull(projectRole, "projectRole must not be null");
        Objects.requireNonNull(joinedAt, "joinedAt must not be null");
    }
}

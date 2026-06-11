package com.tusistema.project.domain.model;

import com.tusistema.project.domain.model.enums.ProjectStatus;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Objects;
import java.util.UUID;

public record Project(
    UUID id,
    String tenantId,
    String name,
    String description,
    ProjectStatus status,
    String visibility,
    String ownerId,
    LocalDate startDate,
    LocalDate dueDate,
    Instant createdAt,
    Instant updatedAt
) {

    public Project {
        Objects.requireNonNull(id, "id must not be null");
        Objects.requireNonNull(tenantId, "tenantId must not be null");
        Objects.requireNonNull(name, "name must not be null");
        if (name.isBlank()) throw new IllegalArgumentException("name must not be blank");
        Objects.requireNonNull(status, "status must not be null");
        Objects.requireNonNull(visibility, "visibility must not be null");
        Objects.requireNonNull(createdAt, "createdAt must not be null");
        Objects.requireNonNull(updatedAt, "updatedAt must not be null");
    }

    public Project activate() {
        return new Project(id, tenantId, name, description, ProjectStatus.ACTIVE, visibility, ownerId, startDate, dueDate, createdAt, Instant.now());
    }

    public Project archive() {
        return new Project(id, tenantId, name, description, ProjectStatus.ARCHIVED, visibility, ownerId, startDate, dueDate, createdAt, Instant.now());
    }

    public Project updateDetails(String name, String description) {
        return new Project(id, tenantId, name, description, status, visibility, ownerId, startDate, dueDate, createdAt, Instant.now());
    }
}

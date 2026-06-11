package com.tusistema.project.domain.model;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

public record TaskAttachment(
    UUID id,
    String tenantId,
    UUID taskId,
    UUID commentId,
    String uploadedBy,
    String fileName,
    String originalName,
    String mimeType,
    String storageKey,
    Long sizeBytes,
    Instant uploadedAt,
    Instant deletedAt
) {

    public TaskAttachment {
        Objects.requireNonNull(id, "id must not be null");
        Objects.requireNonNull(tenantId, "tenantId must not be null");
        Objects.requireNonNull(uploadedBy, "uploadedBy must not be null");
        Objects.requireNonNull(fileName, "fileName must not be null");
        Objects.requireNonNull(originalName, "originalName must not be null");
        Objects.requireNonNull(mimeType, "mimeType must not be null");
        Objects.requireNonNull(storageKey, "storageKey must not be null");
        Objects.requireNonNull(sizeBytes, "sizeBytes must not be null");
        Objects.requireNonNull(uploadedAt, "uploadedAt must not be null");
    }

    public TaskAttachment softDelete() {
        return new TaskAttachment(id, tenantId, taskId, commentId, uploadedBy, fileName, originalName,
            mimeType, storageKey, sizeBytes, uploadedAt, Instant.now());
    }

    public boolean isDeleted() {
        return deletedAt != null;
    }
}

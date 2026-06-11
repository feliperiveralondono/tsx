package com.tusistema.project.infrastructure.persistence.mapper;

import com.tusistema.project.domain.model.TaskAttachment;
import com.tusistema.project.infrastructure.persistence.entity.TaskAttachmentEntity;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;

@Component
public class TaskAttachmentMapper {

    public TaskAttachmentEntity toEntity(TaskAttachment domain) {
        var entity = new TaskAttachmentEntity();
        entity.setId(domain.id());
        entity.setTenantId(domain.tenantId());
        entity.setTaskId(domain.taskId());
        entity.setCommentId(domain.commentId());
        entity.setUploadedBy(domain.uploadedBy());
        entity.setFileName(domain.fileName());
        entity.setOriginalName(domain.originalName());
        entity.setMimeType(domain.mimeType());
        entity.setStorageKey(domain.storageKey());
        entity.setSizeBytes(domain.sizeBytes());
        entity.setUploadedAt(toLocalDateTime(domain.uploadedAt()));
        entity.setDeletedAt(toLocalDateTime(domain.deletedAt()));
        return entity;
    }

    public TaskAttachment toDomain(TaskAttachmentEntity entity) {
        return new TaskAttachment(
            entity.getId(),
            entity.getTenantId(),
            entity.getTaskId(),
            entity.getCommentId(),
            entity.getUploadedBy(),
            entity.getFileName(),
            entity.getOriginalName(),
            entity.getMimeType(),
            entity.getStorageKey(),
            entity.getSizeBytes(),
            toInstant(entity.getUploadedAt()),
            toInstant(entity.getDeletedAt())
        );
    }

    private static Instant toInstant(LocalDateTime ldt) {
        return ldt != null ? ldt.toInstant(ZoneOffset.UTC) : null;
    }

    private static LocalDateTime toLocalDateTime(Instant instant) {
        return instant != null ? LocalDateTime.ofInstant(instant, ZoneOffset.UTC) : null;
    }
}

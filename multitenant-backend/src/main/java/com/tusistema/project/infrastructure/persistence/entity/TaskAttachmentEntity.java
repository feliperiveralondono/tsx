package com.tusistema.project.infrastructure.persistence.entity;

import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.Transient;
import org.springframework.data.domain.Persistable;
import org.springframework.data.relational.core.mapping.Column;
import org.springframework.data.relational.core.mapping.Table;

import java.time.LocalDateTime;
import java.util.UUID;

@Table("task_attachments")
public class TaskAttachmentEntity implements Persistable<UUID> {

    @Id
    private UUID id;

    @Transient
    private boolean isNew = true;

    @Column("tenant_id")
    private String tenantId;

    @Column("task_id")
    private UUID taskId;

    @Column("comment_id")
    private UUID commentId;

    @Column("uploaded_by")
    private String uploadedBy;

    @Column("file_name")
    private String fileName;

    @Column("original_name")
    private String originalName;

    @Column("mime_type")
    private String mimeType;

    @Column("storage_key")
    private String storageKey;

    @Column("size_bytes")
    private Long sizeBytes;

    @Column("uploaded_at")
    private LocalDateTime uploadedAt;

    @Column("deleted_at")
    private LocalDateTime deletedAt;

    public TaskAttachmentEntity() {}

    @Override
    public UUID getId() { return id; }

    @Override
    @Transient
    public boolean isNew() { return isNew; }

    public void setId(UUID id) { this.id = id; }
    public void setNew(boolean isNew) { this.isNew = isNew; }
    public String getTenantId() { return tenantId; }
    public void setTenantId(String tenantId) { this.tenantId = tenantId; }
    public UUID getTaskId() { return taskId; }
    public void setTaskId(UUID taskId) { this.taskId = taskId; }
    public UUID getCommentId() { return commentId; }
    public void setCommentId(UUID commentId) { this.commentId = commentId; }
    public String getUploadedBy() { return uploadedBy; }
    public void setUploadedBy(String uploadedBy) { this.uploadedBy = uploadedBy; }
    public String getFileName() { return fileName; }
    public void setFileName(String fileName) { this.fileName = fileName; }
    public String getOriginalName() { return originalName; }
    public void setOriginalName(String originalName) { this.originalName = originalName; }
    public String getMimeType() { return mimeType; }
    public void setMimeType(String mimeType) { this.mimeType = mimeType; }
    public String getStorageKey() { return storageKey; }
    public void setStorageKey(String storageKey) { this.storageKey = storageKey; }
    public Long getSizeBytes() { return sizeBytes; }
    public void setSizeBytes(Long sizeBytes) { this.sizeBytes = sizeBytes; }
    public LocalDateTime getUploadedAt() { return uploadedAt; }
    public void setUploadedAt(LocalDateTime uploadedAt) { this.uploadedAt = uploadedAt; }
    public LocalDateTime getDeletedAt() { return deletedAt; }
    public void setDeletedAt(LocalDateTime deletedAt) { this.deletedAt = deletedAt; }
}

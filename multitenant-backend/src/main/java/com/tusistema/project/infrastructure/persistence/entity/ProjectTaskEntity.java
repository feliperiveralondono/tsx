package com.tusistema.project.infrastructure.persistence.entity;

import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.Transient;
import org.springframework.data.relational.core.mapping.Column;
import org.springframework.data.relational.core.mapping.Table;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Table("project_tasks")
public class ProjectTaskEntity {

    @Id
    private UUID id;

    @Column("tenant_id")
    private String tenantId;

    @Column("project_id")
    private UUID projectId;

    @Column("sprint_id")
    private UUID sprintId;

    @Column("parent_task_id")
    private UUID parentTaskId;

    @Column("assignee_id")
    private String assigneeId;

    @Column("reporter_id")
    private String reporterId;

    @Column("title")
    private String title;

    @Column("description")
    private String description;

    @Column("status")
    private String status;

    @Column("priority")
    private String priority;

    @Column("task_type")
    private String taskType;

    @Column("story_points")
    private Integer storyPoints;

    @Column("estimation_type")
    private String estimationType;

    @Column("estimated_hours")
    private java.math.BigDecimal estimatedHours;

    @Column("start_date")
    private LocalDate startDate;

    @Column("due_date")
    private LocalDateTime dueDate;

    @Column("labels")
    private String labels;

    @Column("external_ticket_id")
    private String externalTicketId;

    @Column("is_user_story")
    private boolean isUserStory;

    @Column("created_at")
    private LocalDateTime createdAt;

    @Column("updated_at")
    private LocalDateTime updatedAt;

    @Column("deleted_at")
    private LocalDateTime deletedAt;

    @Transient
    private Integer totalTimeSpentMinutes;

    public ProjectTaskEntity() {}

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public String getTenantId() { return tenantId; }
    public void setTenantId(String tenantId) { this.tenantId = tenantId; }
    public UUID getProjectId() { return projectId; }
    public void setProjectId(UUID projectId) { this.projectId = projectId; }
    public UUID getSprintId() { return sprintId; }
    public void setSprintId(UUID sprintId) { this.sprintId = sprintId; }
    public UUID getParentTaskId() { return parentTaskId; }
    public void setParentTaskId(UUID parentTaskId) { this.parentTaskId = parentTaskId; }
    public String getAssigneeId() { return assigneeId; }
    public void setAssigneeId(String assigneeId) { this.assigneeId = assigneeId; }
    public String getReporterId() { return reporterId; }
    public void setReporterId(String reporterId) { this.reporterId = reporterId; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getPriority() { return priority; }
    public void setPriority(String priority) { this.priority = priority; }
    public String getTaskType() { return taskType; }
    public void setTaskType(String taskType) { this.taskType = taskType; }
    public Integer getStoryPoints() { return storyPoints; }
    public void setStoryPoints(Integer storyPoints) { this.storyPoints = storyPoints; }
    public String getEstimationType() { return estimationType; }
    public void setEstimationType(String estimationType) { this.estimationType = estimationType; }
    public java.math.BigDecimal getEstimatedHours() { return estimatedHours; }
    public void setEstimatedHours(java.math.BigDecimal estimatedHours) { this.estimatedHours = estimatedHours; }
    public LocalDate getStartDate() { return startDate; }
    public void setStartDate(LocalDate startDate) { this.startDate = startDate; }
    public LocalDateTime getDueDate() { return dueDate; }
    public void setDueDate(LocalDateTime dueDate) { this.dueDate = dueDate; }
    public String getLabels() { return labels; }
    public void setLabels(String labels) { this.labels = labels; }
    public String getExternalTicketId() { return externalTicketId; }
    public void setExternalTicketId(String externalTicketId) { this.externalTicketId = externalTicketId; }
    public boolean isUserStory() { return isUserStory; }
    public void setUserStory(boolean userStory) { isUserStory = userStory; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
    public LocalDateTime getDeletedAt() { return deletedAt; }
    public void setDeletedAt(LocalDateTime deletedAt) { this.deletedAt = deletedAt; }
    public Integer getTotalTimeSpentMinutes() { return totalTimeSpentMinutes; }
    public void setTotalTimeSpentMinutes(Integer totalTimeSpentMinutes) { this.totalTimeSpentMinutes = totalTimeSpentMinutes; }
}

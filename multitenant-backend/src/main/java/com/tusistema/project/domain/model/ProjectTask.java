package com.tusistema.project.domain.model;

import com.tusistema.project.domain.model.enums.TaskStatus;
import com.tusistema.project.domain.model.enums.TaskType;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

public record ProjectTask(
    UUID id,
    String tenantId,
    UUID projectId,
    UUID sprintId,
    UUID parentTaskId,
    String assigneeId,
    String reporterId,
    String title,
    String description,
    TaskStatus status,
    String priority,
    TaskType taskType,
    Integer storyPoints,
    String estimationType,
    BigDecimal estimatedHours,
    java.time.LocalDate startDate,
    java.time.LocalDate dueDate,
    List<String> labels,
    String externalTicketId,
    boolean isUserStory,
    Integer totalTimeSpentMinutes,
    Instant createdAt,
    Instant updatedAt
) {

    public ProjectTask {
        Objects.requireNonNull(id, "id must not be null");
        Objects.requireNonNull(tenantId, "tenantId must not be null");
        Objects.requireNonNull(reporterId, "reporterId must not be null");
        Objects.requireNonNull(title, "title must not be null");
        Objects.requireNonNull(status, "status must not be null");
        Objects.requireNonNull(priority, "priority must not be null");
        Objects.requireNonNull(taskType, "taskType must not be null");
        Objects.requireNonNull(labels, "labels must not be null");
        Objects.requireNonNull(createdAt, "createdAt must not be null");
        Objects.requireNonNull(updatedAt, "updatedAt must not be null");
    }

    public ProjectTask changeStatus(TaskStatus newStatus) {
        if (!status.allowedTransitions().contains(newStatus)) {
            throw new IllegalArgumentException("Invalid transition: " + status + " -> " + newStatus);
        }
        return new ProjectTask(id, tenantId, projectId, sprintId, parentTaskId, assigneeId, reporterId,
            title, description, newStatus, priority, taskType, storyPoints, estimationType, estimatedHours, startDate, dueDate, labels,
            externalTicketId, isUserStory, totalTimeSpentMinutes, createdAt, Instant.now());
    }

    public ProjectTask assignTo(String assigneeId) {
        return new ProjectTask(id, tenantId, projectId, sprintId, parentTaskId, assigneeId, reporterId,
            title, description, status, priority, taskType, storyPoints, estimationType, estimatedHours, startDate, dueDate, labels,
            externalTicketId, isUserStory, totalTimeSpentMinutes, createdAt, Instant.now());
    }

    public ProjectTask convertToUserStory(String title, String description) {
        return new ProjectTask(id, tenantId, projectId, sprintId, parentTaskId, assigneeId, reporterId,
            title, description, status, priority, TaskType.USER_STORY, storyPoints, estimationType, estimatedHours, startDate, dueDate, labels,
            externalTicketId, true, totalTimeSpentMinutes, createdAt, Instant.now());
    }

    public ProjectTask moveToSprint(UUID sprintId) {
        return new ProjectTask(id, tenantId, projectId, sprintId, parentTaskId, assigneeId, reporterId,
            title, description, status, priority, taskType, storyPoints, estimationType, estimatedHours, startDate, dueDate, labels,
            externalTicketId, isUserStory, totalTimeSpentMinutes, createdAt, Instant.now());
    }

    public ProjectTask removeFromSprint() {
        return new ProjectTask(id, tenantId, projectId, null, parentTaskId, assigneeId, reporterId,
            title, description, status, priority, taskType, storyPoints, estimationType, estimatedHours, startDate, dueDate, labels,
            externalTicketId, isUserStory, totalTimeSpentMinutes, createdAt, Instant.now());
    }

    public boolean isLooseTask() {
        return projectId == null;
    }

    public ProjectTask updateFields(String title, String description, String priority,
                                     Integer storyPoints, String estimationType,
                                     java.math.BigDecimal estimatedHours, LocalDate startDate,
                                     LocalDate dueDate, List<String> labels,
                                     boolean clearStartDate, boolean clearDueDate) {
        return new ProjectTask(id, tenantId, projectId, sprintId, parentTaskId, assigneeId, reporterId,
            title != null ? title : this.title,
            description != null ? description : this.description,
            status,
            priority != null ? priority : this.priority,
            taskType,
            storyPoints != null ? storyPoints : this.storyPoints,
            estimationType != null ? estimationType : this.estimationType,
            estimatedHours != null ? estimatedHours : this.estimatedHours,
            startDate != null ? startDate : (clearStartDate ? null : this.startDate),
            dueDate != null ? dueDate : (clearDueDate ? null : this.dueDate),
            labels != null ? labels : this.labels,
            externalTicketId, isUserStory, totalTimeSpentMinutes, createdAt, Instant.now());
    }
}

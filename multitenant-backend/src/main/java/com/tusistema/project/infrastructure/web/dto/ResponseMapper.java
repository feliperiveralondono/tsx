package com.tusistema.project.infrastructure.web.dto;

import com.tusistema.project.domain.model.Project;
import com.tusistema.project.domain.model.ProjectMember;
import com.tusistema.project.domain.model.ProjectTask;
import com.tusistema.project.domain.model.Sprint;
import com.tusistema.project.domain.model.TaskAttachment;
import com.tusistema.project.domain.model.TaskTimeEntry;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class ResponseMapper {

    public ProjectResponse toProjectResponse(Project project) {
        return new ProjectResponse(
            project.id(),
            project.tenantId(),
            project.name(),
            project.description(),
            project.status().name(),
            project.visibility(),
            project.ownerId(),
            project.startDate(),
            project.dueDate(),
            project.createdAt() != null ? project.createdAt().toString() : null,
            project.updatedAt() != null ? project.updatedAt().toString() : null
        );
    }

    public SprintResponse toSprintResponse(Sprint sprint) {
        return new SprintResponse(
            sprint.id(),
            sprint.projectId(),
            sprint.name(),
            sprint.goal(),
            sprint.status().name(),
            sprint.startDate(),
            sprint.endDate(),
            sprint.velocity(),
            sprint.createdAt() != null ? sprint.createdAt().toString() : null,
            sprint.updatedAt() != null ? sprint.updatedAt().toString() : null
        );
    }

    public TaskResponse toTaskResponse(ProjectTask task, Integer attachmentCount) {
        return new TaskResponse(
            task.id(),
            task.title(),
            task.description(),
            task.status().name(),
            task.priority(),
            task.taskType().name(),
            task.assigneeId(),
            task.reporterId(),
            task.projectId(),
            task.sprintId(),
            task.storyPoints(),
            task.estimationType(),
            task.estimatedHours(),
            task.startDate(),
            task.dueDate(),
            task.externalTicketId(),
            task.isUserStory(),
            task.labels(),
            task.createdAt() != null ? task.createdAt().toString() : null,
            task.updatedAt() != null ? task.updatedAt().toString() : null,
            task.totalTimeSpentMinutes(),
            attachmentCount
        );
    }

    public TaskResponse toTaskResponse(ProjectTask task) {
        return toTaskResponse(task, 0);
    }

    public AttachmentResponse toAttachmentResponse(TaskAttachment attachment) {
        return toAttachmentResponse(attachment, null);
    }

    public AttachmentResponse toAttachmentResponse(TaskAttachment attachment, String downloadUrl) {
        return new AttachmentResponse(
            attachment.id(),
            attachment.taskId(),
            attachment.fileName(),
            attachment.originalName(),
            attachment.mimeType(),
            attachment.sizeBytes(),
            attachment.uploadedBy(),
            attachment.uploadedAt() != null ? attachment.uploadedAt().toString() : null,
            downloadUrl
        );
    }

    public MemberResponse toMemberResponse(ProjectMember member) {
        return toMemberResponse(member, member.userId(), null);
    }

    public MemberResponse toMemberResponse(ProjectMember member, String userName, String userEmail) {
        return new MemberResponse(
            member.projectId(),
            member.userId(),
            member.tenantId(),
            member.projectRole().name(),
            member.joinedAt() != null ? member.joinedAt().toString() : null,
            userName,
            userEmail
        );
    }

    public record ProjectResponse(
        java.util.UUID id,
        String tenantId,
        String name,
        String description,
        String status,
        String visibility,
        String ownerId,
        java.time.LocalDate startDate,
        java.time.LocalDate dueDate,
        String createdAt,
        String updatedAt
    ) {}

    public record SprintResponse(
        java.util.UUID id,
        java.util.UUID projectId,
        String name,
        String goal,
        String status,
        java.time.LocalDate startDate,
        java.time.LocalDate endDate,
        Integer velocity,
        String createdAt,
        String updatedAt
    ) {}

    public record TaskResponse(
        java.util.UUID id,
        String title,
        String description,
        String status,
        String priority,
        String taskType,
        String assigneeId,
        String reporterId,
        java.util.UUID projectId,
        java.util.UUID sprintId,
        Integer storyPoints,
        String estimationType,
        java.math.BigDecimal estimatedHours,
        java.time.LocalDate startDate,
        java.time.LocalDate dueDate,
        String externalTicketId,
        Boolean isUserStory,
        List<String> labels,
        String createdAt,
        String updatedAt,
        Integer totalTimeSpentMinutes,
        Integer attachmentCount
    ) {}

    public record AttachmentResponse(
        java.util.UUID id,
        java.util.UUID taskId,
        String fileName,
        String originalName,
        String mimeType,
        Long sizeBytes,
        String uploadedBy,
        String uploadedAt,
        String downloadUrl
    ) {}

    public record MemberResponse(
        java.util.UUID projectId,
        String userId,
        String tenantId,
        String projectRole,
        String joinedAt,
        String userName,
        String userEmail
    ) {}

    public TimeEntryResponse toTimeEntryResponse(TaskTimeEntry entry) {
        return new TimeEntryResponse(
            entry.id(),
            entry.taskId(),
            entry.userId(),
            entry.comment(),
            entry.timeSpentMinutes(),
            entry.createdAt() != null ? entry.createdAt().toString() : null
        );
    }

    public record TimeEntryResponse(
        java.util.UUID id,
        java.util.UUID taskId,
        String userId,
        String comment,
        Integer timeSpentMinutes,
        String createdAt
    ) {}
}

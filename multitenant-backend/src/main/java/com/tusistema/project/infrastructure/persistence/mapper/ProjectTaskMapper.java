package com.tusistema.project.infrastructure.persistence.mapper;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tusistema.project.domain.model.ProjectTask;
import com.tusistema.project.domain.model.enums.TaskStatus;
import com.tusistema.project.domain.model.enums.TaskType;
import com.tusistema.project.infrastructure.persistence.entity.ProjectTaskEntity;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Collections;
import java.util.List;

@Component
public class ProjectTaskMapper {

    private static final TypeReference<List<String>> LABELS_TYPE = new TypeReference<>() {};

    private final ObjectMapper objectMapper;

    public ProjectTaskMapper(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public ProjectTaskEntity toEntity(ProjectTask domain) {
        var entity = new ProjectTaskEntity();
        entity.setId(domain.id());
        entity.setTenantId(domain.tenantId());
        entity.setProjectId(domain.projectId());
        entity.setSprintId(domain.sprintId());
        entity.setParentTaskId(domain.parentTaskId());
        entity.setAssigneeId(domain.assigneeId());
        entity.setReporterId(domain.reporterId());
        entity.setTitle(domain.title());
        entity.setDescription(domain.description());
        entity.setStatus(domain.status().name());
        entity.setPriority(domain.priority());
        entity.setTaskType(domain.taskType().name());
        entity.setStoryPoints(domain.storyPoints());
        entity.setEstimationType(domain.estimationType());
        entity.setEstimatedHours(domain.estimatedHours());
        entity.setStartDate(domain.startDate());
        entity.setDueDate(domain.dueDate() != null ? domain.dueDate().atStartOfDay() : null);
        entity.setLabels(serializeLabels(domain.labels()));
        entity.setExternalTicketId(domain.externalTicketId());
        entity.setUserStory(domain.isUserStory());
        entity.setTotalTimeSpentMinutes(domain.totalTimeSpentMinutes());
        entity.setCreatedAt(toLocalDateTime(domain.createdAt()));
        entity.setUpdatedAt(toLocalDateTime(domain.updatedAt()));
        return entity;
    }

    public ProjectTask toDomain(ProjectTaskEntity entity) {
        return new ProjectTask(
            entity.getId(),
            entity.getTenantId(),
            entity.getProjectId(),
            entity.getSprintId(),
            entity.getParentTaskId(),
            entity.getAssigneeId(),
            entity.getReporterId() != null ? entity.getReporterId() : "system",
            entity.getTitle(),
            entity.getDescription(),
            TaskStatus.valueOf(entity.getStatus()),
            entity.getPriority() != null ? entity.getPriority() : "MEDIUM",
            entity.getTaskType() != null ? TaskType.valueOf(entity.getTaskType()) : TaskType.TASK,
            entity.getStoryPoints(),
            entity.getEstimationType(),
            entity.getEstimatedHours(),
            entity.getStartDate(),
            entity.getDueDate() != null ? entity.getDueDate().toLocalDate() : null,
            deserializeLabels(entity.getLabels()),
            entity.getExternalTicketId(),
            entity.isUserStory(),
            entity.getTotalTimeSpentMinutes(),
            toInstant(entity.getCreatedAt()),
            toInstant(entity.getUpdatedAt())
        );
    }

    private String serializeLabels(List<String> labels) {
        if (labels == null || labels.isEmpty()) {
            return "[]";
        }
        try {
            return objectMapper.writeValueAsString(labels);
        } catch (JsonProcessingException e) {
            throw new RuntimeException("Failed to serialize labels to JSON", e);
        }
    }

    private List<String> deserializeLabels(String labelsJson) {
        if (labelsJson == null || labelsJson.isBlank()) {
            return Collections.emptyList();
        }
        try {
            return objectMapper.readValue(labelsJson, LABELS_TYPE);
        } catch (JsonProcessingException e) {
            return Collections.emptyList();
        }
    }

    private static Instant toInstant(LocalDateTime ldt) {
        return ldt != null ? ldt.toInstant(ZoneOffset.UTC) : null;
    }

    private static LocalDateTime toLocalDateTime(Instant instant) {
        return instant != null ? LocalDateTime.ofInstant(instant, ZoneOffset.UTC) : null;
    }
}

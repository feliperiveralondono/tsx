package com.tusistema.project.infrastructure.web.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record HoursTrackingRow(
    String projectName,
    String taskTitle,
    String activity,
    String userId,
    LocalDateTime createdAt,
    Integer timeSpentMinutes,
    BigDecimal estimatedHours,
    LocalDate taskCreatedAt,
    LocalDate taskDueDate,
    Double percentage
) {
    public static HoursTrackingRow fromRow(java.util.Map<String, Object> row) {
        Integer timeSpentMinutes = row.get("time_spent_minutes") != null
            ? ((Number) row.get("time_spent_minutes")).intValue() : null;
        BigDecimal estimatedHours = row.get("estimated_hours") != null
            ? (BigDecimal) row.get("estimated_hours") : null;

        Double percentage = null;
        if (estimatedHours != null && estimatedHours.compareTo(BigDecimal.ZERO) > 0
            && timeSpentMinutes != null && timeSpentMinutes > 0) {
            double pct = (timeSpentMinutes / (estimatedHours.doubleValue() * 60)) * 100;
            percentage = Math.round(pct * 10.0) / 10.0;
        }

        return new HoursTrackingRow(
            (String) row.get("project_name"),
            (String) row.get("task_title"),
            (String) row.get("activity"),
            (String) row.get("user_id"),
            row.get("created_at") != null ? ((java.time.LocalDateTime) row.get("created_at")) : null,
            timeSpentMinutes,
            estimatedHours,
            row.get("task_created_at") != null ? ((java.time.LocalDate) row.get("task_created_at")) : null,
            row.get("task_due_date") != null ? ((java.time.LocalDateTime) row.get("task_due_date")).toLocalDate() : null,
            percentage
        );
    }
}

package com.tusistema.integration;

import java.util.List;

public record TicketDetailDTO(
    long id,
    String title,
    String description,
    String type,
    String status,
    String priority,
    String assignedTo,
    Long userId,
    String createdAt,
    String updatedAt,
    List<String> tags,
    boolean externallyValidated
) {}

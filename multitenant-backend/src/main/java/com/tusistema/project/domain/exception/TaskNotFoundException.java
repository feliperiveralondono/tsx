package com.tusistema.project.domain.exception;

import java.util.UUID;

public class TaskNotFoundException extends RuntimeException {

    public TaskNotFoundException(UUID taskId, String tenantId) {
        super("Task " + taskId + " not found for tenant " + tenantId);
    }
}

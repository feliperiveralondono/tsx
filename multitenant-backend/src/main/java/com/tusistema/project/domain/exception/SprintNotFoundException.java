package com.tusistema.project.domain.exception;

import java.util.UUID;

public class SprintNotFoundException extends RuntimeException {

    public SprintNotFoundException(UUID sprintId, String tenantId) {
        super("Sprint " + sprintId + " not found for tenant " + tenantId);
    }
}

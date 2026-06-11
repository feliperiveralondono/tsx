package com.tusistema.project.domain.exception;

import java.util.UUID;

public class ProjectNotFoundException extends RuntimeException {

    public ProjectNotFoundException(UUID projectId, String tenantId) {
        super("Project " + projectId + " not found for tenant " + tenantId);
    }
}

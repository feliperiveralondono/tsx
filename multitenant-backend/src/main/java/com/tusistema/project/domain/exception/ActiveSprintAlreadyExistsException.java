package com.tusistema.project.domain.exception;

import java.util.UUID;

public class ActiveSprintAlreadyExistsException extends RuntimeException {

    public ActiveSprintAlreadyExistsException(UUID projectId) {
        super("El proyecto " + projectId + " ya tiene un Sprint activo");
    }
}

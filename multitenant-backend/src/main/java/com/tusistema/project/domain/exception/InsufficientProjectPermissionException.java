package com.tusistema.project.domain.exception;

public class InsufficientProjectPermissionException extends RuntimeException {

    public InsufficientProjectPermissionException(String userId, String action) {
        super("User " + userId + " does not have permission to " + action);
    }
}

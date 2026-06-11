package com.tusistema.project.domain.exception;

import java.util.UUID;

public class SprintHasTasksException extends RuntimeException {

    public SprintHasTasksException(UUID sprintId, int taskCount) {
        super("Sprint " + sprintId + " has " + taskCount + " task(s). Remove or move them before deleting.");
    }
}

package com.tusistema.project.domain.exception;

import com.tusistema.project.domain.model.enums.TaskStatus;

public class InvalidTaskTransitionException extends RuntimeException {

    public InvalidTaskTransitionException(TaskStatus from, TaskStatus to) {
        super("Transición inválida: " + from + " -> " + to);
    }
}

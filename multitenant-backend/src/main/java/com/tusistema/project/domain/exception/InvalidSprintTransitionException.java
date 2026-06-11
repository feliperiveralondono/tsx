package com.tusistema.project.domain.exception;

import com.tusistema.project.domain.model.enums.SprintStatus;

public class InvalidSprintTransitionException extends RuntimeException {

    public InvalidSprintTransitionException(SprintStatus from, SprintStatus to) {
        super("Invalid sprint transition: " + from + " -> " + to);
    }
}

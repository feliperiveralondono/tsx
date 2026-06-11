package com.tusistema.project.domain.model.enums;

import java.util.Set;

public enum TaskStatus {

    BACKLOG,
    TODO,
    IN_PROGRESS,
    QA,
    DONE,
    CANCELLED;

    public boolean isTerminal() {
        return this == DONE || this == CANCELLED;
    }

    public Set<TaskStatus> allowedTransitions() {
        return switch (this) {
            case BACKLOG -> Set.of(TODO);
            case TODO -> Set.of(IN_PROGRESS, BACKLOG);
            case IN_PROGRESS -> Set.of(QA, TODO);
            case QA -> Set.of(DONE, IN_PROGRESS);
            case DONE -> Set.of();
            case CANCELLED -> Set.of();
        };
    }
}

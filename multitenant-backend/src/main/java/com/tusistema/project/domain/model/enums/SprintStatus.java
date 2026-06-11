package com.tusistema.project.domain.model.enums;

public enum SprintStatus {

    PLANNING,
    ACTIVE,
    COMPLETED;

    public boolean canTransitionTo(SprintStatus next) {
        return switch (this) {
            case PLANNING -> next == ACTIVE;
            case ACTIVE -> next == COMPLETED;
            case COMPLETED -> false;
        };
    }
}

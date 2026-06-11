package com.tusistema.project.domain.model.enums;

public enum ProjectRole {

    PM,
    PO,
    DEVELOPER,
    VIEWER;

    public boolean canManageSprints() {
        return this == PM || this == PO;
    }

    public boolean canCreateTasks() {
        return this == PM || this == PO || this == DEVELOPER;
    }
}

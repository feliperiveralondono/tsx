package com.tusistema.project.domain.policy;

import com.tusistema.project.domain.model.enums.GlobalRole;
import com.tusistema.project.domain.model.enums.ProjectRole;

public final class ProjectPermissionPolicy {

    private ProjectPermissionPolicy() {
    }

    public static boolean canCreateProject(GlobalRole role) {
        return role == GlobalRole.SUPER_ADMIN || role == GlobalRole.ADMIN_EMPRESA || role == GlobalRole.PM;
    }

    public static boolean canManageSprints(GlobalRole globalRole, ProjectRole projectRole) {
        return globalRole == GlobalRole.SUPER_ADMIN
            || globalRole == GlobalRole.ADMIN_EMPRESA
            || projectRole == ProjectRole.PM
            || projectRole == ProjectRole.PO;
    }

    public static boolean canCreateTask(GlobalRole globalRole, ProjectRole projectRole, boolean isLooseTask) {
        if (globalRole == GlobalRole.SUPER_ADMIN || globalRole == GlobalRole.ADMIN_EMPRESA) return true;
        if (projectRole == ProjectRole.PM || projectRole == ProjectRole.PO || projectRole == ProjectRole.DEVELOPER) return true;
        return isLooseTask && globalRole == GlobalRole.AGENTE;
    }

    public static boolean canMoveTask(GlobalRole globalRole, ProjectRole projectRole) {
        return globalRole == GlobalRole.SUPER_ADMIN
            || globalRole == GlobalRole.ADMIN_EMPRESA
            || projectRole == ProjectRole.PM
            || projectRole == ProjectRole.PO
            || projectRole == ProjectRole.DEVELOPER;
    }

    public static boolean canAssignTask(GlobalRole globalRole, ProjectRole projectRole) {
        return globalRole == GlobalRole.SUPER_ADMIN
            || globalRole == GlobalRole.ADMIN_EMPRESA
            || projectRole == ProjectRole.PM
            || projectRole == ProjectRole.PO
            || projectRole == ProjectRole.DEVELOPER;
    }

    public static boolean canUploadAttachment(GlobalRole globalRole) {
        return globalRole != GlobalRole.USUARIO_FINAL;
    }

    public static boolean canDeleteAttachment(GlobalRole globalRole, ProjectRole projectRole,
                                               String requestUserId, String attachmentOwnerId) {
        if (requestUserId != null && requestUserId.equals(attachmentOwnerId)) return true;
        return globalRole == GlobalRole.SUPER_ADMIN
            || globalRole == GlobalRole.ADMIN_EMPRESA
            || projectRole == ProjectRole.PM;
    }
}

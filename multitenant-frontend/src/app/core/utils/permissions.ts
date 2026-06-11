import type {
  GlobalRole,
  ProjectRole,
  TaskStatus,
} from '../types/domain.types';

export const permissions = {
  canCreateProject(globalRole: GlobalRole): boolean {
    return globalRole === 'SUPER_ADMIN' || globalRole === 'ADMIN_EMPRESA' || globalRole === 'PM';
  },

  canManageSprints(
    globalRole: GlobalRole,
    projectRole: ProjectRole | null,
  ): boolean {
    if (globalRole === 'SUPER_ADMIN' || globalRole === 'ADMIN_EMPRESA' || globalRole === 'PM') return true;
    return projectRole === 'PM';
  },

  canCreateTask(
    globalRole: GlobalRole,
    projectRole: ProjectRole | null,
    isLoose: boolean,
  ): boolean {
    if (globalRole === 'SUPER_ADMIN' || globalRole === 'ADMIN_EMPRESA' || globalRole === 'PM') return true;
    if (projectRole === 'PM' || projectRole === 'PO') return true;
    if (projectRole === 'DEVELOPER') return true;
    if (isLoose && globalRole === 'AGENTE') return true;
    return false;
  },

  canMoveTask(
    globalRole: GlobalRole,
    projectRole: ProjectRole | null,
  ): boolean {
    if (globalRole === 'SUPER_ADMIN' || globalRole === 'ADMIN_EMPRESA' || globalRole === 'PM') return true;
    return projectRole === 'PM' || projectRole === 'PO' || projectRole === 'DEVELOPER';
  },

  canAssignTask(
    globalRole: GlobalRole,
    projectRole: ProjectRole | null,
  ): boolean {
    if (globalRole === 'SUPER_ADMIN' || globalRole === 'ADMIN_EMPRESA' || globalRole === 'PM') return true;
    return projectRole === 'PM' || projectRole === 'PO';
  },

  canUploadAttachment(globalRole: GlobalRole): boolean {
    if (globalRole === 'SUPER_ADMIN' || globalRole === 'ADMIN_EMPRESA' || globalRole === 'PM') return true;
    if (globalRole === 'AGENTE') return true;
    return false;
  },

  canDeleteAttachment(
    globalRole: GlobalRole,
    projectRole: ProjectRole | null,
    currentUserId: string,
    ownerId: string,
  ): boolean {
    if (globalRole === 'SUPER_ADMIN' || globalRole === 'ADMIN_EMPRESA' || globalRole === 'PM') return true;
    if (projectRole === 'PM' || projectRole === 'PO') return true;
    return currentUserId === ownerId;
  },

  canDeleteProject(
    globalRole: GlobalRole,
    projectRole: ProjectRole | null,
    ownerId: string,
    currentUserId: string,
  ): boolean {
    if (globalRole === 'SUPER_ADMIN' || globalRole === 'ADMIN_EMPRESA' || globalRole === 'PM') return true;
    if (currentUserId === ownerId) return true;
    if (projectRole === 'PM') return true;
    return false;
  },

  canArchiveProject(
    globalRole: GlobalRole,
    projectRole: ProjectRole | null,
    ownerId: string,
    currentUserId: string,
  ): boolean {
    if (globalRole === 'SUPER_ADMIN') return true;
    if (projectRole === 'PM' && currentUserId === ownerId) return true;
    if (globalRole === 'PM') return true;
    return false;
  },

  canManageMembers(
    globalRole: GlobalRole,
    projectRole: ProjectRole | null,
  ): boolean {
    if (globalRole === 'SUPER_ADMIN' || globalRole === 'ADMIN_EMPRESA' || globalRole === 'PM') return true;
    return projectRole === 'PM' || projectRole === 'PO';
  },

  getAllowedTaskTransitions(currentStatus: TaskStatus): TaskStatus[] {
    switch (currentStatus) {
      case 'BACKLOG':    return ['TODO', 'CANCELLED'];
      case 'TODO':       return ['IN_PROGRESS', 'BACKLOG', 'CANCELLED'];
      case 'IN_PROGRESS': return ['QA', 'TODO', 'CANCELLED'];
      case 'QA':         return ['DONE', 'IN_PROGRESS', 'CANCELLED'];
      case 'DONE':       return ['CANCELLED'];
      case 'CANCELLED':  return ['BACKLOG'];
    }
  },
};

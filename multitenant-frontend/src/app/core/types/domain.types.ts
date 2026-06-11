export type GlobalRole =
  | 'SUPER_ADMIN'
  | 'ADMIN_EMPRESA'
  | 'PM'
  | 'AGENTE'
  | 'USUARIO_FINAL';

export type ProjectRole = 'PM' | 'PO' | 'DEVELOPER' | 'VIEWER';

export type TaskStatus =
  | 'BACKLOG' | 'TODO' | 'IN_PROGRESS' | 'QA' | 'DONE' | 'CANCELLED';

export type TaskType = 'TASK' | 'USER_STORY' | 'BUG' | 'SPIKE';

export type SprintStatus = 'PLANNING' | 'ACTIVE' | 'COMPLETED';

export type ProjectStatus =
  | 'PLANNING' | 'ACTIVE' | 'ON_HOLD' | 'ARCHIVED' | 'COMPLETED';

export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type Visibility = 'PRIVATE' | 'INTERNAL' | 'PUBLIC';

export type ProjectVisibility = Visibility;

export interface Project {
  id: string;
  tenantId: string;
  name: string;
  description: string;
  status: ProjectStatus;
  visibility: Visibility;
  ownerId: string;
  startDate: string;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface Sprint {
  id: string;
  projectId: string;
  tenantId: string;
  name: string;
  goal: string;
  status: SprintStatus;
  startDate: string;
  endDate: string;
  velocity: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectTask {
  id: string;
  tenantId: string;
  projectId: string | null;
  sprintId: string | null;
  parentTaskId: string | null;
  assigneeId: string | null;
  reporterId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  taskType: TaskType;
  storyPoints: number | null;
  estimationType?: 'STORY_POINTS' | 'ESTIMATED_HOURS' | null;
  estimatedHours?: number | null;
  totalTimeSpentMinutes?: number;
  startDate: string | null;
  dueDate: string | null;
  labels: string[];
  externalTicketId: string | null;
  isUserStory: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TaskAttachment {
  id: string;
  tenantId: string;
  taskId: string | null;
  commentId: string | null;
  uploadedBy: string;
  fileName: string;
  originalName: string;
  mimeType: string;
  storageKey: string;
  sizeBytes: number;
  uploadedAt: string;
  deletedAt: string | null;
}

export interface ProjectMember {
  projectId: string;
  userId: string;
  tenantId: string;
  projectRole: ProjectRole;
  joinedAt: string;
  userName?: string;
  userEmail?: string;
}

export interface AuthUser {
  userId: string;
  email: string;
  fullName: string;
  tenantId: string;
  globalRole: GlobalRole;
  avatarUrl?: string;
}

export interface ApiError {
  error: string;
  message: string;
  timestamp: string;
  path: string;
}

export interface TaskTimeEntry {
  id: string;
  taskId: string;
  userId: string;
  comment?: string;
  timeSpentMinutes: number;
  createdAt: string;
}

export interface TasksByStatus {
  BACKLOG: ProjectTask[];
  TODO: ProjectTask[];
  IN_PROGRESS: ProjectTask[];
  QA: ProjectTask[];
  DONE: ProjectTask[];
  CANCELLED: ProjectTask[];
}

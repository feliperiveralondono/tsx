import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import type {
  Project,
  Sprint,
  ProjectTask,
  TaskAttachment,
  TaskTimeEntry,
  TaskStatus,
  ProjectMember,
} from '../types/domain.types';
import {
  MOCK_PROJECTS,
  MOCK_SPRINTS,
  MOCK_TASKS,
  MOCK_ATTACHMENTS,
  MOCK_MEMBERS,
  MOCK_TIME_ENTRIES,
} from '../mocks/mock-data';
import { AuthService } from './auth.service';

export interface CreateProjectRequest {
  name: string;
  description?: string;
  visibility?: string;
  startDate?: string;
  dueDate?: string;
}

export interface CreateSprintRequest {
  name: string;
  goal?: string;
  startDate: string;
  endDate: string;
}

export interface CompleteSprintRequest {
  endDate?: string;
}

export interface CreateTaskRequest {
  projectId: string;
  sprintId?: string;
  title: string;
  description?: string;
  taskType?: string;
  priority?: string;
  assigneeId?: string;
  storyPoints?: number | null;
  estimationType?: string | null;
  estimatedHours?: number | null;
  startDate?: string | null;
  dueDate?: string | null;
}

export interface ConvertTicketRequest {
  externalTicketId: string;
  newTitle: string;
  newDescription: string;
}

export interface HoursTrackingFilter {
  startDate?: string;
  endDate?: string;
  projectId?: string;
  userId?: string;
  page?: number;
  size?: number;
}

export interface HoursTrackingRow {
  projectName: string;
  taskTitle: string;
  activity: string;
  userId: string;
  createdAt: string;
  timeSpentMinutes: number;
  estimatedHours: number | null;
  taskCreatedAt: string | null;
  taskDueDate: string | null;
  percentage: number | null;
}

export interface HoursTrackingPageResponse {
  content: HoursTrackingRow[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly useMock = environment.useMock;
  private readonly baseUrl = environment.apiUrl;

  private get currentTenantId(): string {
    return this.auth.currentUser()?.tenantId ?? 'tenant-tsx';
  }

  // ── Projects ──

  getProjects(): Observable<Project[]> {
    return this.mockOrReal(
      [...MOCK_PROJECTS],
      this.http.get<Project[]>(`${this.baseUrl}/api/v1/projects`),
    );
  }

  getProjectById(id: string): Observable<Project> {
    const mock = MOCK_PROJECTS.find(p => p.id === id);
    if (!mock && this.useMock) throw new Error(`Project ${id} not found`);
    return this.mockOrReal(
      { ...mock! },
      this.http.get<Project>(`${this.baseUrl}/api/v1/projects/${id}`),
    );
  }

  createProject(data: CreateProjectRequest): Observable<Project> {
    const mock: Project = {
      id: `proj-${Date.now()}`,
      tenantId: this.currentTenantId,
      name: data.name,
      description: data.description ?? '',
      status: 'PLANNING',
      visibility: (data.visibility as any) ?? 'PRIVATE',
      ownerId: 'user-pm',
      startDate: data.startDate ?? '',
      dueDate: data.dueDate ?? '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      deletedAt: null,
    };
    return this.mockOrReal(
      mock,
      this.http.post<Project>(`${this.baseUrl}/api/v1/projects`, data),
    );
  }

  getProjectMembers(id: string): Observable<ProjectMember[]> {
    return this.mockOrReal(
      MOCK_MEMBERS.filter(m => m.projectId === id),
      this.http.get<ProjectMember[]>(`${this.baseUrl}/api/v1/projects/${id}/members`),
    );
  }

  addProjectMember(projectId: string, userId: string, role: string): Observable<ProjectMember> {
    const mock: ProjectMember = {
      projectId,
      userId,
      tenantId: this.currentTenantId,
      projectRole: role as any,
      joinedAt: new Date().toISOString(),
      userName: userId,
      userEmail: '',
    };
    MOCK_MEMBERS.push(mock);
    return this.mockOrReal(
      { ...mock },
      this.http.post<ProjectMember>(`${this.baseUrl}/api/v1/projects/${projectId}/members`, { userId, role }),
    );
  }

  removeProjectMember(projectId: string, userId: string): Observable<void> {
    return this.mockOrReal(
      void 0,
      this.http.delete<void>(`${this.baseUrl}/api/v1/projects/${projectId}/members/${userId}`),
    );
  }

  archiveProject(id: string): Observable<Project> {
    const mock = MOCK_PROJECTS.find(p => p.id === id);
    if (mock) {
      mock.status = 'ARCHIVED';
    }
    return this.mockOrReal(
      { ...mock! },
      this.http.patch<Project>(`${this.baseUrl}/api/v1/projects/${id}/archive`, {}),
    );
  }

  deleteProject(id: string): Observable<void> {
    const idx = MOCK_PROJECTS.findIndex(p => p.id === id);
    if (idx >= 0) MOCK_PROJECTS.splice(idx, 1);
    return this.mockOrReal(
      undefined,
      this.http.delete<void>(`${this.baseUrl}/api/v1/projects/${id}`),
    );
  }

  // ── Sprints ──

  getSprintsByProject(projectId: string): Observable<Sprint[]> {
    const list = MOCK_SPRINTS.filter(s => s.projectId === projectId);
    return this.mockOrReal(
      [...list],
      this.http.get<Sprint[]>(`${this.baseUrl}/api/v1/projects/${projectId}/sprints`),
    );
  }

  createSprint(projectId: string, data: CreateSprintRequest): Observable<Sprint> {
    const mock: Sprint = {
      id: `sprint-${Date.now()}`,
      projectId,
      tenantId: this.currentTenantId,
      name: data.name,
      goal: data.goal ?? '',
      status: 'PLANNING',
      startDate: '',
      endDate: '',
      velocity: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    MOCK_SPRINTS.push(mock);
    return this.mockOrReal(
      { ...mock },
      this.http.post<Sprint>(`${this.baseUrl}/api/v1/projects/${projectId}/sprints`, data),
    );
  }

  deleteSprint(projectId: string, sprintId: string): Observable<void> {
    const idx = MOCK_SPRINTS.findIndex(s => s.id === sprintId);
    if (idx >= 0) MOCK_SPRINTS.splice(idx, 1);
    return this.mockOrReal(
      undefined,
      this.http.delete<void>(`${this.baseUrl}/api/v1/projects/${projectId}/sprints/${sprintId}`),
    );
  }

  activateSprint(projectId: string, sprintId: string): Observable<Sprint> {
    const mock = MOCK_SPRINTS.find(s => s.id === sprintId);
    if (mock) mock.status = 'ACTIVE';
    return this.mockOrReal(
      { ...mock! },
      this.http.patch<Sprint>(`${this.baseUrl}/api/v1/projects/${projectId}/sprints/${sprintId}/activate`, {}),
    );
  }

  completeSprint(projectId: string, sprintId: string, data: CompleteSprintRequest): Observable<Sprint> {
    const mock = MOCK_SPRINTS.find(s => s.id === sprintId);
    if (mock) mock.status = 'COMPLETED';
    return this.mockOrReal(
      { ...mock! },
      this.http.patch<Sprint>(`${this.baseUrl}/api/v1/projects/${projectId}/sprints/${sprintId}/complete`, data),
    );
  }

  // ── Tasks ──

  getTaskById(id: string): Observable<ProjectTask> {
    const mock = MOCK_TASKS.find(t => t.id === id);
    return this.mockOrReal(
      { ...mock! },
      this.http.get<ProjectTask>(`${this.baseUrl}/api/v1/tasks/${id}`),
    );
  }

  getTasksBySprintId(sprintId: string): Observable<ProjectTask[]> {
    const list = MOCK_TASKS.filter(t => t.sprintId === sprintId);
    return this.mockOrReal(
      [...list],
      this.http.get<ProjectTask[]>(`${this.baseUrl}/api/v1/tasks/search?sprintId=${sprintId}`),
    );
  }

  getTasksByProject(projectId: string): Observable<ProjectTask[]> {
    const list = MOCK_TASKS.filter(t => t.projectId === projectId);
    return this.mockOrReal(
      [...list],
      this.http.get<ProjectTask[]>(`${this.baseUrl}/api/v1/tasks/search?projectId=${projectId}`),
    );
  }

  getMyTasks(): Observable<ProjectTask[]> {
    const list = MOCK_TASKS.filter(t => t.assigneeId === 'user-dev');
    return this.mockOrReal(
      [...list],
      this.http.get<ProjectTask[]>(`${this.baseUrl}/api/v1/tasks/my`),
    );
  }

  createTask(data: CreateTaskRequest): Observable<ProjectTask> {
    const mock: ProjectTask = {
      id: `task-${Date.now()}`,
      tenantId: this.currentTenantId,
      projectId: data.projectId,
      sprintId: data.sprintId ?? null,
      parentTaskId: null,
      assigneeId: data.assigneeId ?? null,
      reporterId: 'user-pm',
      title: data.title,
      description: data.description ?? '',
      status: 'BACKLOG',
      priority: (data.priority as any) ?? 'MEDIUM',
      taskType: (data.taskType as any) ?? 'TASK',
      storyPoints: data.storyPoints ?? null,
      estimationType: data.estimationType as any ?? null,
      estimatedHours: data.estimatedHours ?? null,
      startDate: data.startDate ?? null,
      dueDate: data.dueDate ?? null,
      labels: [],
      externalTicketId: null,
      isUserStory: data.taskType === 'USER_STORY',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    MOCK_TASKS.push(mock);
    return this.mockOrReal(
      { ...mock },
      this.http.post<ProjectTask>(`${this.baseUrl}/api/v1/tasks`, data),
    );
  }

  moveTask(taskId: string, newStatus: TaskStatus): Observable<ProjectTask> {
    const mock = MOCK_TASKS.find(t => t.id === taskId);
    if (mock) mock.status = newStatus;
    return this.mockOrReal(
      { ...mock! },
      this.http.patch<ProjectTask>(`${this.baseUrl}/api/v1/tasks/${taskId}/status`, { newStatus }),
    );
  }

  updateTask(taskId: string, changes: Partial<ProjectTask>): Observable<ProjectTask> {
    const mock = MOCK_TASKS.find(t => t.id === taskId);
    if (mock) Object.assign(mock, changes);
    return this.mockOrReal(
      { ...mock! },
      this.http.patch<ProjectTask>(`${this.baseUrl}/api/v1/tasks/${taskId}`, changes),
    );
  }

  moveTaskToSprint(taskId: string, sprintId: string): Observable<ProjectTask> {
    const mock = MOCK_TASKS.find(t => t.id === taskId);
    if (mock) mock.sprintId = sprintId;
    return this.mockOrReal(
      { ...mock! },
      this.http.post<ProjectTask>(`${this.baseUrl}/api/v1/tasks/${taskId}/move-to-sprint/${sprintId}`, {}),
    );
  }

  removeFromSprint(taskId: string): Observable<ProjectTask> {
    const mock = MOCK_TASKS.find(t => t.id === taskId);
    if (mock) mock.sprintId = undefined as any;
    return this.mockOrReal(
      { ...mock! },
      this.http.patch<ProjectTask>(`${this.baseUrl}/api/v1/tasks/${taskId}/remove-from-sprint`, {}),
    );
  }

  assignTask(taskId: string, assigneeId: string): Observable<ProjectTask> {
    const mock = MOCK_TASKS.find(t => t.id === taskId);
    if (mock) mock.assigneeId = assigneeId;
    return this.mockOrReal(
      { ...mock! },
      this.http.patch<ProjectTask>(`${this.baseUrl}/api/v1/tasks/${taskId}/assign`, { assigneeId }),
    );
  }

  convertToUserStory(taskId: string, data: ConvertTicketRequest): Observable<ProjectTask> {
    const mock = MOCK_TASKS.find(t => t.id === taskId);
    if (mock) {
      mock.taskType = 'USER_STORY';
      mock.isUserStory = true;
      mock.title = data.newTitle;
      mock.description = data.newDescription;
      mock.externalTicketId = data.externalTicketId;
    }
    return this.mockOrReal(
      { ...mock! },
      this.http.post<ProjectTask>(`${this.baseUrl}/api/v1/tasks/${taskId}/convert-to-story`, data),
    );
  }

  // ── Time Entries ──

  createTimeEntry(taskId: string, data: { timeSpentMinutes: number; comment?: string }): Observable<TaskTimeEntry> {
    const mock: TaskTimeEntry = {
      id: `time-${Date.now()}`,
      taskId,
      userId: 'user-dev',
      comment: data.comment,
      timeSpentMinutes: data.timeSpentMinutes,
      createdAt: new Date().toISOString(),
    };
    return this.mockOrReal(
      { ...mock },
      this.http.post<TaskTimeEntry>(`${this.baseUrl}/api/v1/tasks/${taskId}/time-entries`, data),
    );
  }

  getTaskTimeEntries(taskId: string): Observable<TaskTimeEntry[]> {
    return this.mockOrReal(
      [],
      this.http.get<TaskTimeEntry[]>(`${this.baseUrl}/api/v1/tasks/${taskId}/time-entries`),
    );
  }

  // ── Reports ──

  getHoursTrackingReport(filters: HoursTrackingFilter): Observable<HoursTrackingPageResponse> {
    const params = new URLSearchParams();
    if (filters.startDate) params.set('startDate', filters.startDate);
    if (filters.endDate) params.set('endDate', filters.endDate);
    if (filters.projectId) params.set('projectId', filters.projectId);
    if (filters.userId) params.set('userId', filters.userId);
    if (filters.page != null) params.set('page', String(filters.page));
    if (filters.size != null) params.set('size', String(filters.size));
    const qs = params.toString();
    const url = `${this.baseUrl}/api/v1/reports/hours-tracking${qs ? '?' + qs : ''}`;
    const filtered = MOCK_TIME_ENTRIES.filter(e => {
      if (filters.startDate && e.createdAt < filters.startDate) return false;
      if (filters.endDate && e.createdAt > filters.endDate + 'T23:59:59Z') return false;
      if (filters.projectId) {
        const p = MOCK_PROJECTS.find(p => p.id === filters.projectId);
        if (p && e.projectName !== p.name) return false;
      }
      if (filters.userId && e.userId !== filters.userId) return false;
      return true;
    });
    const size = filters.size || 50;
    const page = filters.page || 0;
    const totalElements = filtered.length;
    const totalPages = Math.ceil(totalElements / size);
    const paged = filtered.slice(page * size, (page + 1) * size);
    const mockResp: HoursTrackingPageResponse = {
      content: paged, page, size, totalElements, totalPages,
    };
    return this.mockOrReal(
      mockResp,
      this.http.get<HoursTrackingPageResponse>(url),
    );
  }

  exportHoursTrackingExcel(filters: HoursTrackingFilter): Observable<Blob> {
    const params = new URLSearchParams();
    if (filters.startDate) params.set('startDate', filters.startDate);
    if (filters.endDate) params.set('endDate', filters.endDate);
    if (filters.projectId) params.set('projectId', filters.projectId);
    if (filters.userId) params.set('userId', filters.userId);
    const qs = params.toString();
    const url = `${this.baseUrl}/api/v1/reports/hours-tracking/export${qs ? '?' + qs : ''}`;
    return this.http.get(url, { responseType: 'blob' });
  }

  // ── Attachments ──

  getAttachments(taskId: string): Observable<TaskAttachment[]> {
    const list = MOCK_ATTACHMENTS.filter(a => a.taskId === taskId);
    return this.mockOrReal(
      [...list],
      this.http.get<TaskAttachment[]>(`${this.baseUrl}/api/v1/tasks/${taskId}/attachments`),
    );
  }

  uploadAttachment(taskId: string, file: File): Observable<TaskAttachment> {
    const mock: TaskAttachment = {
      id: `att-${Date.now()}`,
      tenantId: this.currentTenantId,
      taskId,
      commentId: null,
      uploadedBy: 'user-dev',
      fileName: file.name,
      originalName: file.name,
      mimeType: file.type || 'application/octet-stream',
      storageKey: `tenant-tsx/task-${taskId}/${file.name}`,
      sizeBytes: file.size,
      uploadedAt: new Date().toISOString(),
      deletedAt: null,
    };
    MOCK_ATTACHMENTS.push(mock);
    const mock$ = of({ ...mock });
    if (this.useMock) return mock$;
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<TaskAttachment>(
      `${this.baseUrl}/api/v1/tasks/${taskId}/attachments`, formData,
    );
  }

  deleteAttachment(attachmentId: string, taskId?: string): Observable<void> {
    const idx = MOCK_ATTACHMENTS.findIndex(a => a.id === attachmentId);
    if (idx >= 0) MOCK_ATTACHMENTS.splice(idx, 1);
    const path = taskId
      ? `${this.baseUrl}/api/v1/tasks/${taskId}/attachments/${attachmentId}`
      : `${this.baseUrl}/api/v1/tasks/attachments/${attachmentId}`;
    return this.mockOrReal(
      undefined,
      this.http.delete<void>(path),
    );
  }

  getAttachmentUrl(attachmentId: string, taskId?: string): Observable<{ url: string; expiresIn: number }> {
    const path = taskId
      ? `${this.baseUrl}/api/v1/tasks/${taskId}/attachments/${attachmentId}/url`
      : `${this.baseUrl}/api/v1/tasks/attachments/${attachmentId}/url`;
    return this.mockOrReal(
      { url: `https://mock-storage.example.com/${attachmentId}`, expiresIn: 3600 },
      this.http.get<{ url: string; expiresIn: number }>(path),
    );
  }

  deleteTask(taskId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/api/v1/tasks/${taskId}`);
  }

  // ── Mock helper ──

  private mockOrReal<T>(mockValue: T, real$: Observable<T>): Observable<T> {
    if (this.useMock) {
      return of(mockValue);
    }
    return real$;
  }
}

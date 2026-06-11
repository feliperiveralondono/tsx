import { Injectable, inject, WritableSignal } from '@angular/core';
import { MessageService } from 'primeng/api';
import { Observable, of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import type { ProjectTask, TaskStatus } from '../../core/types/domain.types';
import { ApiService } from '../../core/services/api.service';

export interface KanbanColumn {
  status: TaskStatus;
  label: string;
  color: string;
}

@Injectable()
export class SprintBoardService {
  private readonly apiService = inject(ApiService);
  private readonly messageService = inject(MessageService);

  moveTask(
    allTasksSignal: WritableSignal<ProjectTask[]>,
    taskId: string,
    fromStatus: TaskStatus,
    toStatus: TaskStatus,
  ): Observable<ProjectTask> {
    const snapshot = allTasksSignal();

    allTasksSignal.update(tasks =>
      tasks.map(t => (t.id === taskId ? { ...t, status: toStatus } : t)),
    );

    if (toStatus === 'DONE' || fromStatus === 'DONE') {
      const isComplete = toStatus === 'DONE';
      this.messageService.add({
        severity: isComplete ? 'success' : 'warn',
        summary: isComplete ? 'Tarea completada' : 'Tarea reabierta',
        detail: isComplete ? '¡Buen trabajo!' : 'La tarea ha sido reabierta',
        life: 3000,
      });
    }

    return this.apiService.moveTask(taskId, toStatus).pipe(
      tap(() => {
        allTasksSignal.update(tasks =>
          tasks.map(t =>
            t.id === taskId ? { ...t, status: toStatus } : t,
          ),
        );
      }),
      catchError(() => {
        allTasksSignal.set(snapshot);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudo mover la tarea. Se revirtió el cambio.',
          life: 4000,
        });
        return of(snapshot.find(t => t.id === taskId)!);
      }),
    );
  }
}

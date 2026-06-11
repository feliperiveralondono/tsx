import { Component, inject, signal } from '@angular/core';
import { CardModule } from 'primeng/card';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { Router } from '@angular/router';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { TaskFormComponent, type CreateTaskPayload } from '../../shared/components/task-form/task-form.component';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-create-task',
  standalone: true,
  imports: [CardModule, ToastModule, PageHeaderComponent, TaskFormComponent],
  providers: [MessageService],
  template: `
    <app-page-header title="Nueva Tarea" subtitle="Crear una nueva tarea en el proyecto" [showBreadcrumb]="true" />

    <div class="create-task">
      <p-card>
        <app-task-form (formSubmit)="onSubmit($event)" (formCancel)="cancel()" [showCancel]="true" />
      </p-card>
    </div>

    <p-toast />
  `,
  styles: [`
    .create-task { padding: 1.5rem 2rem; max-width: 720px; }
  `]
})
export class CreateTaskComponent {
  private readonly api = inject(ApiService);
  private readonly messageService = inject(MessageService);
  private readonly router = inject(Router);

  onSubmit(data: CreateTaskPayload): void {
    this.api.createTask(data).subscribe({
      next: (task) => {
        this.messageService.add({
          severity: 'success',
          summary: 'Tarea creada',
          detail: `${task.title} ha sido creada`,
        });
        this.router.navigate(['/tasks', task.id]);
      },
      error: () => {
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'No se pudo crear la tarea',
        });
      },
    });
  }

  cancel(): void {
    this.router.navigate(['/tasks']);
  }
}

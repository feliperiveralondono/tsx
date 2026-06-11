import { Component, input, output, signal, computed, DestroyRef, OnInit, inject } from '@angular/core';
import { Subject, debounceTime } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { InputTextModule } from 'primeng/inputtext';
import { IconFieldModule } from 'primeng/iconfield';
import { AvatarModule } from 'primeng/avatar';
import { SelectButtonModule } from 'primeng/selectbutton';
import { ButtonModule } from 'primeng/button';
import { ChipModule } from 'primeng/chip';
import { TooltipModule } from 'primeng/tooltip';
import { FormsModule } from '@angular/forms';
import type { ProjectTask, Priority, TaskType } from '../../../core/types/domain.types';
import { MOCK_USERS_LIST } from '../../../core/mocks/mock-data';

export interface BoardFilters {
  searchTerm: string;
  assigneeIds: string[];
  priorities: Priority[];
  taskTypes: TaskType[];
}

const PRIORITY_OPTIONS: { label: string; value: Priority }[] = [
  { label: 'Baja', value: 'LOW' },
  { label: 'Media', value: 'MEDIUM' },
  { label: 'Alta', value: 'HIGH' },
  { label: 'Crítica', value: 'CRITICAL' },
];

const TYPE_OPTIONS: { label: string; value: TaskType }[] = [
  { label: 'Tarea', value: 'TASK' },
  { label: 'Historia', value: 'USER_STORY' },
  { label: 'Bug', value: 'BUG' },
  { label: 'Spike', value: 'SPIKE' },
];

@Component({
  selector: 'app-board-filters',
  standalone: true,
  imports: [
    InputTextModule, IconFieldModule, AvatarModule, SelectButtonModule,
    ButtonModule, ChipModule, TooltipModule, FormsModule,
  ],
  template: `
    <div class="filters">
      <p-iconfield>
        <input
          pInputText
          type="text"
          [ngModel]="searchTerm()"
          (ngModelChange)="onSearch($event)"
          placeholder="Buscar tareas…"
          class="search-input"
        />
      </p-iconfield>

      <!-- Assignee avatars -->
      <div class="assignee-stack">
        @for (userId of uniqueAssignees(); track userId) {
          @let user = getUser(userId);
          <p-avatar
            [label]="(user?.fullName ?? '?')[0]"
            size="normal"
            [class.selected]="selectedAssignees().includes(userId)"
            (click)="toggleAssignee(userId)"
            [pTooltip]="user?.fullName ?? userId"
            tooltipPosition="top"
          />
        }
      </div>

      <!-- Priority filter -->
      <p-selectButton
        [options]="PRIORITY_OPTIONS"
        [(ngModel)]="selectedPriorities"
        optionLabel="label"
        optionValue="value"
        [multiple]="true"
      />

      <!-- Type filter -->
      <p-selectButton
        [options]="TYPE_OPTIONS"
        [(ngModel)]="selectedTaskTypes"
        optionLabel="label"
        optionValue="value"
        [multiple]="true"
      />

      @if (hasActiveFilters()) {
        <button pButton label="Limpiar" severity="secondary" (click)="clearFilters()" class="p-button-text"></button>
      }

      <p-chip [label]="filteredCount() + ' de ' + totalCount()" />
    </div>
  `,
  styles: [`
    .filters { display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap; padding: 0.75rem 1rem; background: #fff; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.06); margin-bottom: 1rem; }
    .search-input { width: 200px; }
    .assignee-stack { display: flex; gap: 0.25rem; }
    .assignee-stack p-avatar { cursor: pointer; opacity: 0.5; transition: opacity 0.15s; }
    .assignee-stack p-avatar.selected { opacity: 1; outline: 2px solid #8454D1; outline-offset: 2px; }
  `]
})
export class BoardFiltersComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);

  readonly allTasks = input<ProjectTask[]>([]);
  readonly totalCount = input(0);
  readonly filtersChanged = output<BoardFilters>();

  readonly searchTerm = signal('');
  readonly selectedAssignees = signal<string[]>([]);
  readonly selectedPriorities = signal<Priority[]>([]);
  readonly selectedTaskTypes = signal<TaskType[]>([]);

  readonly PRIORITY_OPTIONS = PRIORITY_OPTIONS;
  readonly TYPE_OPTIONS = TYPE_OPTIONS;

  readonly filteredCount = computed(() => this.allTasks().length);

  private searchSubject = new Subject<string>();

  ngOnInit(): void {
    this.searchSubject.pipe(
      debounceTime(300),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(term => {
      this.searchTerm.set(term);
      this.emitFilters();
    });
  }

  readonly uniqueAssignees = computed(() =>
    [...new Set(this.allTasks()
      .filter(t => t.assigneeId)
      .map(t => t.assigneeId!))],
  );

  readonly hasActiveFilters = computed(() =>
    !!this.searchTerm() ||
    this.selectedAssignees().length > 0 ||
    this.selectedPriorities().length > 0 ||
    this.selectedTaskTypes().length > 0,
  );

  getUser(userId: string) {
    return MOCK_USERS_LIST.find(u => u.userId === userId);
  }

  onSearch(value: string): void {
    this.searchSubject.next(value);
  }

  toggleAssignee(userId: string): void {
    this.selectedAssignees.update(list =>
      list.includes(userId)
        ? list.filter(id => id !== userId)
        : [...list, userId],
    );
    this.emitFilters();
  }

  clearFilters(): void {
    this.searchTerm.set('');
    this.selectedAssignees.set([]);
    this.selectedPriorities.set([]);
    this.selectedTaskTypes.set([]);
    this.searchSubject.next('');
    this.emitFilters();
  }

  private emitFilters(): void {
    this.filtersChanged.emit({
      searchTerm: this.searchTerm(),
      assigneeIds: this.selectedAssignees(),
      priorities: this.selectedPriorities(),
      taskTypes: this.selectedTaskTypes(),
    });
  }
}

import {
  Component, inject, input, signal, computed, effect, ViewChild,
  ElementRef, AfterViewInit,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { CheckboxModule } from 'primeng/checkbox';
import { MultiSelectModule } from 'primeng/multiselect';
import type { Sprint, ProjectTask, ProjectMember } from '../../../core/types/domain.types';
import { AuthService } from '../../../core/services/auth.service';
import { GanttService } from './gantt.service';
import type { GanttRow, GanttViewMode, GanttFilters, GanttTooltipData } from './gantt.types';

@Component({
  selector: 'app-gantt-chart',
  standalone: true,
  imports: [
    DatePipe, FormsModule, ButtonModule, TooltipModule, CheckboxModule, MultiSelectModule,
  ],
  templateUrl: './gantt-chart.component.html',
  styleUrl: './gantt-chart.component.scss',
})
export class GanttChartComponent implements AfterViewInit {

  readonly projectId = input.required<string>();
  readonly sprints = input.required<Sprint[]>();
  readonly tasks = input.required<ProjectTask[]>();
  readonly members = input.required<ProjectMember[]>();

  private readonly ganttSvc = inject(GanttService);
  private readonly authSvc = inject(AuthService);

  constructor() {
    effect((onCleanup) => {
      const rows = this.ganttSvc.buildRows(
        this.sprints(),
        this.tasks(),
        this.members()
      );
      const timer = setTimeout(() => this.allRows.set(rows));
      onCleanup(() => clearTimeout(timer));
    });
  }

  @ViewChild('ganttCanvas') canvasRef!: ElementRef<HTMLDivElement>;
  @ViewChild('rowsPanel') rowsRef!: ElementRef<HTMLDivElement>;

  readonly filters = signal<GanttFilters>({
    viewMode: 'WEEK',
    showWeekends: true,
    assigneeIds: [],
    statuses: [],
    hideCompleted: false,
  });

  readonly allRows = signal<GanttRow[]>([]);
  readonly visibleRows = computed(() =>
    this.ganttSvc.applyFilters(this.allRows(), this.filters())
  );
  readonly dateRange = computed(() =>
    this.ganttSvc.getDateRange(this.visibleRows())
  );
  readonly timeColumns = computed(() =>
    this.ganttSvc.getTimeColumns(
      this.dateRange().from,
      this.dateRange().to,
      this.filters().viewMode
    )
  );
  readonly totalCanvasWidth = computed(() =>
    this.timeColumns().reduce((sum, col) => sum + col.widthPx, 0)
  );

  readonly timeHeaderGroups = computed(() => {
    const cols = this.timeColumns();
    const mode = this.filters().viewMode;
    const groups: { label: string; widthPx: number }[] = [];
    if (mode === 'MONTH') {
      for (const col of cols) {
        const year = col.date.getFullYear().toString();
        const last = groups[groups.length - 1];
        if (last?.label === year) {
          last.widthPx += col.widthPx;
        } else {
          groups.push({ label: year, widthPx: col.widthPx });
        }
      }
    } else if (mode === 'QUARTER') {
      for (const col of cols) {
        groups.push({ label: col.date.getFullYear().toString(), widthPx: col.widthPx });
      }
    } else if (mode === 'WEEK') {
      for (const col of cols) {
        const m = col.date.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });
        const last = groups[groups.length - 1];
        if (last?.label === m) {
          last.widthPx += col.widthPx;
        } else {
          groups.push({ label: m, widthPx: col.widthPx });
        }
      }
    } else {
      for (const col of cols) {
        groups.push({ label: '', widthPx: col.widthPx });
      }
    }
    return groups;
  });

  readonly ROW_HEIGHT_PX = 40;
  readonly LEFT_PANEL_PX = 340;
  readonly SCROLLBAR_PX = 8;

  readonly todayOffsetX = computed(() => {
    const { from } = this.dateRange();
    const cols = this.timeColumns();
    if (!cols.length) return 0;
    const colW = cols[0]?.widthPx ?? 120;
    const mode = this.filters().viewMode;
    const now = new Date();
    const dayMs = 86400000;
    const diffDays = (now.getTime() - from.getTime()) / dayMs;

    let unitPerDay: number;
    switch (mode) {
      case 'DAY': unitPerDay = colW; break;
      case 'WEEK': unitPerDay = colW / 7; break;
      case 'MONTH': unitPerDay = colW / 30; break;
      case 'QUARTER': unitPerDay = colW / 90; break;
    }
    return Math.max(0, diffDays * unitPerDay);
  });

  readonly barPositions = computed(() => {
    const map = new Map<string, { x: number; width: number; y: number }>();
    const { from } = this.dateRange();
    const colW = this.timeColumns()[0]?.widthPx ?? 120;
    const mode = this.filters().viewMode;
    this.visibleRows().forEach((row, i) => {
      const pos = this.ganttSvc.getBarPosition(row, from, colW, mode);
      map.set(row.id, { ...pos, y: i * this.ROW_HEIGHT_PX });
    });
    return map;
  });

  readonly dependencyPaths = computed(() =>
    this.ganttSvc.getDependencyPaths(
      this.visibleRows(),
      this.barPositions(),
      this.ROW_HEIGHT_PX
    )
  );

  readonly memberOptions = computed(() =>
    this.members().map(m => ({
      label: m.userId,
      value: m.userId,
    }))
  );

  readonly selectedAssignees = signal<string[]>([]);
  readonly showWeekends = signal(true);
  readonly hideCompleted = signal(false);

  readonly tooltipData = signal<GanttTooltipData | null>(null);
  readonly tooltipVisible = signal(false);
  readonly tooltipX = signal(0);
  readonly tooltipY = signal(0);

  private scrollLeft = 0;

  readonly legendItems = [
    { label: 'Sprint', color: '#534AB7' },
    { label: 'Tarea', color: '#185FA5' },
    { label: 'Historia', color: '#0F6E56' },
    { label: 'Bug', color: '#993C1D' },
    { label: 'Subtarea', color: '#854F0B' },
    { label: 'Completado', color: '#3B6D11' },
    { label: 'Cancelado', color: '#888780' },
  ];

  readonly todayDate = new Date();

  ngAfterViewInit(): void {
    const canvas = this.canvasRef?.nativeElement;
    if (canvas) {
      canvas.addEventListener('scroll', () => {
        this.scrollLeft = canvas.scrollLeft;
        const header = document.getElementById('gantt-time-header');
        if (header) header.scrollLeft = this.scrollLeft;
      });
    }
    setTimeout(() => this.scrollToToday(), 300);
  }

  toggleRow(rowId: string): void {
    this.allRows.update(rows =>
      this.ganttSvc.toggleCollapse(rowId, rows)
    );
  }

  hasChildren(row: GanttRow): boolean {
    return this.allRows().some(r => r.parentId === row.id);
  }

  onBarHover(event: MouseEvent, row: GanttRow): void {
    const daysLeft = this.ganttSvc.getDaysOverdue(row);
    this.tooltipData.set({
      title: row.title,
      type: row.type,
      status: row.status,
      priority: row.priority,
      assignee: row.assigneeName ?? 'Sin asignar',
      start: row.startDate.toLocaleDateString('es-CO'),
      end: row.endDate.toLocaleDateString('es-CO'),
      progress: row.progress,
      daysLeft: Math.abs(daysLeft),
      isOverdue: daysLeft > 0,
    });
    this.tooltipX.set(event.clientX + 12);
    this.tooltipY.set(event.clientY - 8);
    this.tooltipVisible.set(true);
  }

  onBarLeave(): void {
    this.tooltipVisible.set(false);
  }

  scrollToToday(): void {
    const offset = this.todayOffsetX() - this.LEFT_PANEL_PX / 2;
    const canvas = this.canvasRef?.nativeElement;
    if (canvas) {
      canvas.scrollLeft = Math.max(0, offset);
    }
  }

  setViewMode(mode: string): void {
    this.filters.update(f => ({ ...f, viewMode: mode as GanttViewMode }));
    setTimeout(() => this.scrollToToday(), 100);
  }

  toggleWeekends(): void {
    this.filters.update(f => ({ ...f, showWeekends: !f.showWeekends }));
    this.showWeekends.update(v => !v);
  }

  toggleHideCompleted(): void {
    this.filters.update(f => ({ ...f, hideCompleted: !f.hideCompleted }));
    this.hideCompleted.update(v => !v);
  }

  exportCsv(): void {
    this.ganttSvc.exportToCsv(this.visibleRows());
  }

  getRowIndent(row: GanttRow): number {
    return row.depth * 16;
  }

  getTypeIcon(type: string): string {
    switch (type) {
      case 'SPRINT': return 'pi pi-flag';
      case 'EPIC': return 'pi pi-book';
      case 'TASK': return 'pi pi-check-square';
      case 'SUBTASK': return 'pi pi-circle';
      default: return 'pi pi-circle';
    }
  }

  getInitials(name: string | null): string {
    if (!name) return '?';
    return name.slice(0, 2).toUpperCase();
  }

  isToday(date: Date): boolean {
    const now = new Date();
    return date.getDate() === now.getDate()
      && date.getMonth() === now.getMonth()
      && date.getFullYear() === now.getFullYear();
  }

  isWeekend(date: Date): boolean {
    const d = date.getDay();
    return d === 0 || d === 6;
  }

  getColumnX(index: number): number {
    let x = 0;
    const cols = this.timeColumns();
    for (let i = 0; i < index && i < cols.length; i++) {
      x += cols[i].widthPx;
    }
    return x;
  }

  getTodayDiamondPoints(): string {
    const x = this.todayOffsetX();
    const topY = 0;
    return `${x},${topY} ${x + 6},${topY + 6} ${x},${topY + 12} ${x - 6},${topY + 6}`;
  }

  getMilestonePoints(posX: number, rowIndex: number): string {
    const y = rowIndex * this.ROW_HEIGHT_PX + this.ROW_HEIGHT_PX / 2;
    return `${posX},${y - 6} ${posX + 6},${y} ${posX},${y + 6} ${posX - 6},${y}`;
  }

  trackById(_: number, row: GanttRow): string {
    return row.id;
  }
}

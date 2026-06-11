import { Injectable } from '@angular/core';
import type { Sprint, ProjectTask, ProjectMember, TaskStatus } from '../../../core/types/domain.types';
import type { GanttRow, GanttRowType, GanttViewMode, GanttFilters } from './gantt.types';

@Injectable({ providedIn: 'root' })
export class GanttService {

  buildRows(
    sprints: Sprint[],
    tasks: ProjectTask[],
    members: ProjectMember[]
  ): GanttRow[] {
    const rows: GanttRow[] = [];
    const memberMap = new Map<string, string>();
    for (const m of members) {
      memberMap.set(m.userId, m.userId);
    }

    const sprintMap = new Map(sprints.map(s => [s.id, s]));

    const sprintTasks = tasks.filter(t => t.sprintId && sprintMap.has(t.sprintId));
    const noSprintTasks = tasks.filter(t => !t.sprintId || !sprintMap.has(t.sprintId));

    for (const sprint of sprints) {
      const sprintStart = sprint.startDate ? new Date(sprint.startDate) : null;
      const sprintEnd = sprint.endDate ? new Date(sprint.endDate) : null;
      if (!sprintStart || !sprintEnd) continue;

      rows.push({
        id: `gantt-${sprint.id}`,
        parentId: null,
        type: 'SPRINT',
        title: sprint.name,
        assigneeId: null,
        assigneeName: null,
        status: sprint.status === 'ACTIVE' ? 'IN_PROGRESS' : sprint.status === 'COMPLETED' ? 'DONE' : 'TODO',
        priority: 'MEDIUM',
        startDate: sprintStart,
        endDate: sprintEnd,
        progress: 0,
        isExpanded: true,
        isCollapsed: false,
        depth: 0,
        color: '#534AB7',
        dependencies: [],
      });
    }

    for (const task of sprintTasks) {
      const taskStart = task.createdAt ? new Date(task.createdAt) : new Date();
      const taskEnd = task.dueDate ? new Date(task.dueDate) : new Date(taskStart.getTime() + 7 * 86400000);

      const assigneeName = task.assigneeId ? (memberMap.get(task.assigneeId) ?? task.assigneeId) : null;

      rows.push({
        id: `gantt-${task.id}`,
        parentId: task.sprintId ? `gantt-${task.sprintId}` : null,
        type: task.taskType === 'USER_STORY' ? 'EPIC' : 'TASK',
        title: task.title,
        assigneeId: task.assigneeId,
        assigneeName,
        status: task.status,
        priority: task.priority,
        startDate: taskStart,
        endDate: taskEnd,
        progress: task.status === 'DONE' ? 100 : task.status === 'IN_PROGRESS' ? 50 : task.status === 'TODO' ? 10 : 0,
        isExpanded: true,
        isCollapsed: false,
        depth: 1,
        color: this.getBarColor('TASK', task.status),
        dependencies: [],
      });
    }

    const subtasks = tasks.filter(t => t.parentTaskId);
    for (const task of subtasks) {
      const taskStart = task.createdAt ? new Date(task.createdAt) : new Date();
      const taskEnd = task.dueDate ? new Date(task.dueDate) : new Date(taskStart.getTime() + 3 * 86400000);
      const parentGanttId = `gantt-${task.parentTaskId}`;
      const parentExists = rows.some(r => r.id === parentGanttId);
      if (!parentExists) continue;

      const assigneeName = task.assigneeId ? (memberMap.get(task.assigneeId) ?? task.assigneeId) : null;

      rows.push({
        id: `gantt-${task.id}`,
        parentId: parentGanttId,
        type: 'SUBTASK',
        title: task.title,
        assigneeId: task.assigneeId,
        assigneeName,
        status: task.status,
        priority: task.priority,
        startDate: taskStart,
        endDate: taskEnd,
        progress: task.status === 'DONE' ? 100 : 0,
        isExpanded: true,
        isCollapsed: false,
        depth: 2,
        color: '#854F0B',
        dependencies: [],
      });
    }

    if (noSprintTasks.length > 0) {
      const hasDates = noSprintTasks.filter(t => t.createdAt || t.dueDate);
      if (hasDates.length > 0) {
        const minDate = new Date(Math.min(...hasDates.map(t => new Date(t.createdAt || Date.now()).getTime())));
        const maxDate = new Date(Math.max(...hasDates.map(t => t.dueDate ? new Date(t.dueDate).getTime() : new Date(t.createdAt || Date.now()).getTime())));

        rows.push({
          id: 'gantt-no-sprint',
          parentId: null,
          type: 'SPRINT',
          title: 'Sin Sprint',
          assigneeId: null,
          assigneeName: null,
          status: 'TODO',
          priority: 'MEDIUM',
          startDate: minDate,
          endDate: maxDate,
          progress: 0,
          isExpanded: true,
          isCollapsed: false,
          depth: 0,
          color: '#888780',
          dependencies: [],
        });

        for (const task of noSprintTasks) {
          if (!task.createdAt && !task.dueDate) continue;
          const taskStart = task.createdAt ? new Date(task.createdAt) : new Date();
          const taskEnd = task.dueDate ? new Date(task.dueDate) : new Date(taskStart.getTime() + 7 * 86400000);

          rows.push({
            id: `gantt-${task.id}`,
            parentId: 'gantt-no-sprint',
            type: 'TASK',
            title: task.title,
            assigneeId: task.assigneeId,
            assigneeName: task.assigneeId ? (memberMap.get(task.assigneeId) ?? task.assigneeId) : null,
            status: task.status,
            priority: task.priority,
            startDate: taskStart,
            endDate: taskEnd,
            progress: task.status === 'DONE' ? 100 : 0,
            isExpanded: true,
            isCollapsed: false,
            depth: 1,
            color: this.getBarColor('TASK', task.status),
            dependencies: [],
          });
        }
      }
    }

    return rows;
  }

  getDateRange(rows: GanttRow[]): { from: Date; to: Date } {
    if (rows.length === 0) {
      const now = new Date();
      return { from: now, to: new Date(now.getTime() + 30 * 86400000) };
    }
    let from = rows[0].startDate;
    let to = rows[0].endDate;
    for (const row of rows) {
      if (row.startDate < from) from = row.startDate;
      if (row.endDate > to) to = row.endDate;
    }
    from = new Date(from.getFullYear(), from.getMonth(), from.getDate() - 7);
    to = new Date(to.getFullYear(), to.getMonth(), to.getDate() + 7);
    return { from, to };
  }

  getTimeColumns(
    from: Date,
    to: Date,
    mode: GanttViewMode
  ): { label: string; date: Date; widthPx: number }[] {
    const cols: { label: string; date: Date; widthPx: number }[] = [];
    const cursor = new Date(from);

    if (mode === 'DAY') {
      while (cursor <= to) {
        cols.push({
          label: cursor.toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric' }),
          date: new Date(cursor),
          widthPx: 40,
        });
        cursor.setDate(cursor.getDate() + 1);
      }
    } else if (mode === 'WEEK') {
      while (cursor <= to) {
        const weekNum = this.getWeekNumber(cursor);
        cols.push({
          label: `Sem ${weekNum}`,
          date: new Date(cursor),
          widthPx: 120,
        });
        cursor.setDate(cursor.getDate() + 7);
      }
    } else if (mode === 'MONTH') {
      while (cursor <= to) {
        cols.push({
          label: cursor.toLocaleDateString('es-CO', { month: 'short', year: 'numeric' }),
          date: new Date(cursor),
          widthPx: 160,
        });
        cursor.setMonth(cursor.getMonth() + 1);
      }
    } else if (mode === 'QUARTER') {
      while (cursor <= to) {
        const q = Math.floor(cursor.getMonth() / 3) + 1;
        cols.push({
          label: `Q${q} ${cursor.getFullYear()}`,
          date: new Date(cursor),
          widthPx: 300,
        });
        cursor.setMonth(cursor.getMonth() + 3);
      }
    }
    return cols;
  }

  getBarPosition(
    row: GanttRow,
    from: Date,
    columnWidthPx: number,
    mode: GanttViewMode
  ): { x: number; width: number } {
    const dayMs = 86400000;
    const diffStart = (row.startDate.getTime() - from.getTime()) / dayMs;
    const diffEnd = (row.endDate.getTime() - row.startDate.getTime()) / dayMs;

    let unitPerDay: number;
    switch (mode) {
      case 'DAY': unitPerDay = 1; break;
      case 'WEEK': unitPerDay = 1 / 7; break;
      case 'MONTH': unitPerDay = 1 / 30; break;
      case 'QUARTER': unitPerDay = 1 / 90; break;
    }

    const x = diffStart * columnWidthPx / (mode === 'DAY' ? 1 : mode === 'WEEK' ? 7 : mode === 'MONTH' ? 30 : 90);
    const width = Math.max(diffEnd * columnWidthPx / (mode === 'DAY' ? 1 : mode === 'WEEK' ? 7 : mode === 'MONTH' ? 30 : 90), 4);
    return { x, width };
  }

  private getWeekNumber(date: Date): number {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7);
    const week1 = new Date(d.getFullYear(), 0, 4);
    return 1 + Math.round(((d.getTime() - week1.getTime()) / 86400000 - 3 + (week1.getDay() + 6) % 7) / 7);
  }

  calcProgress(rowId: string, allRows: GanttRow[]): number {
    const children = allRows.filter(r => r.parentId === rowId);
    if (children.length === 0) {
      const row = allRows.find(r => r.id === rowId);
      return row?.progress ?? 0;
    }
    const total = children.reduce((sum, c) => sum + c.progress, 0);
    return Math.round(total / children.length);
  }

  applyFilters(rows: GanttRow[], filters: GanttFilters): GanttRow[] {
    let filtered = [...rows];

    if (filters.assigneeIds.length > 0) {
      filtered = filtered.filter(r => !r.assigneeId || filters.assigneeIds.includes(r.assigneeId));
    }

    if (filters.statuses.length > 0) {
      filtered = filtered.filter(r => filters.statuses.includes(r.status));
    }

    if (filters.hideCompleted) {
      filtered = filtered.filter(r => r.status !== 'DONE' && r.status !== 'CANCELLED');
    }

    const visibleIds = new Set<string>();
    for (const row of filtered) {
      visibleIds.add(row.id);
      let parent = row.parentId;
      while (parent) {
        visibleIds.add(parent);
        const p = rows.find(r => r.id === parent);
        parent = p?.parentId ?? null;
      }
    }

    const result = rows.filter(r => visibleIds.has(r.id));
    const collapsedIds = new Set(result.filter(r => r.isCollapsed).map(r => r.id));
    return result.filter(r => {
      if (!r.parentId) return true;
      let p: string | null = r.parentId;
      while (p) {
        if (collapsedIds.has(p)) return false;
        const parent = result.find(pr => pr.id === p);
        p = parent?.parentId ?? null;
      }
      return true;
    });
  }

  toggleCollapse(rowId: string, rows: GanttRow[]): GanttRow[] {
    return rows.map(r => {
      if (r.id === rowId) {
        return { ...r, isCollapsed: !r.isCollapsed };
      }
      return r;
    });
  }

  getDependencyPaths(
    rows: GanttRow[],
    barPositions: Map<string, { x: number; width: number; y: number }>,
    rowHeightPx: number
  ): { fromId: string; toId: string; path: string }[] {
    const paths: { fromId: string; toId: string; path: string }[] = [];
    for (const row of rows) {
      for (const depId of row.dependencies) {
        const fromPos = barPositions.get(depId);
        const toPos = barPositions.get(row.id);
        if (!fromPos || !toPos) continue;

        const x1 = fromPos.x + fromPos.width;
        const y1 = fromPos.y + rowHeightPx / 2;
        const x2 = toPos.x;
        const y2 = toPos.y + rowHeightPx / 2;
        const midX = (x1 + x2) / 2;

        const path = `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;
        paths.push({ fromId: depId, toId: row.id, path });
      }
    }
    return paths;
  }

  getBarColor(type: GanttRowType, status: TaskStatus): string {
    if (status === 'DONE') return '#3B6D11';
    if (status === 'CANCELLED') return '#888780';
    if (type === 'SPRINT') return '#534AB7';
    if (type === 'EPIC') return '#0F6E56';
    if (type === 'SUBTASK') return '#854F0B';
    return '#185FA5';
  }

  exportToCsv(rows: GanttRow[]): void {
    const header = 'Título,Tipo,Estado,Prioridad,Inicio,Fin,Progreso%,Asignado\n';
    const csv = header + rows.map(r =>
      `"${r.title}","${r.type}","${r.status}","${r.priority}","${r.startDate.toISOString().slice(0, 10)}","${r.endDate.toISOString().slice(0, 10)}","${r.progress}","${r.assigneeName ?? ''}"`
    ).join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gantt-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  getDaysOverdue(row: GanttRow): number {
    const now = new Date();
    const diff = Math.ceil((now.getTime() - row.endDate.getTime()) / 86400000);
    return diff;
  }
}

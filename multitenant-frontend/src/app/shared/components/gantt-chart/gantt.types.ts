import type { TaskStatus, Priority } from '../../../core/types/domain.types';

export type GanttRowType = 'EPIC' | 'SPRINT' | 'TASK' | 'SUBTASK';
export type GanttViewMode = 'DAY' | 'WEEK' | 'MONTH' | 'QUARTER';

export interface GanttRow {
  id: string;
  parentId: string | null;
  type: GanttRowType;
  title: string;
  assigneeId: string | null;
  assigneeName: string | null;
  status: TaskStatus;
  priority: Priority;
  startDate: Date;
  endDate: Date;
  progress: number;
  isExpanded: boolean;
  isCollapsed: boolean;
  depth: number;
  color: string;
  dependencies: string[];
}

export interface GanttDependency {
  fromId: string;
  toId: string;
  type: 'FINISH_TO_START' | 'START_TO_START';
}

export interface GanttFilters {
  viewMode: GanttViewMode;
  showWeekends: boolean;
  assigneeIds: string[];
  statuses: TaskStatus[];
  hideCompleted: boolean;
}

export interface GanttColumn {
  field: string;
  header: string;
  width: number;
}

export interface GanttTooltipData {
  title: string;
  type: GanttRowType;
  status: TaskStatus;
  priority: Priority;
  assignee: string;
  start: string;
  end: string;
  progress: number;
  daysLeft: number;
  isOverdue: boolean;
}

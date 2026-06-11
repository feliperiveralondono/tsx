export interface TicketReportFilters {
  startDate: string;
  endDate: string;
  status: string[];
  priority: string[];
  source: string[];
  assignedTo: string;
  ratingMin: number | null;
  ratingMax: number | null;
  durationMin: number | null;
  durationMax: number | null;
}

export interface TicketReportRow {
  id: number;
  title: string;
  status: string;
  priority: string;
  source: string;
  type: string;
  assignedTo: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  slaPriority: string | null;
  slaDeadline: string | null;
  csatScore: number | null;
  durationHours: number;
}

export interface TicketReportSummary {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  closed: number;
  avgCsat: number;
  avgMttrHours: number;
  slaCompliancePercent: number;
}

export interface TicketReportDTO {
  summary: TicketReportSummary;
  tickets: TicketReportRow[];
}

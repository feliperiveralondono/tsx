export interface AnalyticsDTO {
  mttrHours: number;
  slaCompliancePercent: number;
  csatAverage: number;
  totalTickets: number;
  openTickets: number;
  resolvedTickets: number;
  breachedTickets: BreachedTicket[];
}

export interface BreachedTicket {
  id: number;
  title: string;
  priority: string;
  assignedTo: string;
  createdAt: string;
  slaDeadline: string;
  hoursExceeded: number;
}

export interface AnalyticsFilters {
  startDate: string;
  endDate: string;
  priority: string;
  category: string;
  agent: string;
}

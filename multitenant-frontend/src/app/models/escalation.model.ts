export interface EscalationRule {
  id: number | null;
  tenantId: string;
  priority: string;
  thresholdPercent: number;
  action: string;
  targetRole: string;
}

export interface EscalationEvent {
  type: string;
  ticketId: number;
  action: string;
  target: string;
}

export interface EscalationAuditEntry {
  id: string;
  ticketId: number;
  tenantId: string;
  priority: string;
  thresholdPercent: number;
  action: string;
  targetRole: string;
  assignedTo: string;
  timestamp: string;
}

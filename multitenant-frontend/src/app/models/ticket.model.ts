export interface TicketDetail {
  id: number;
  title: string;
  description: string;
  type: string;
  status: string;
  priority: string;
  assignedTo: string;
  userId: number | null;
  createdAt: string;
  updatedAt: string;
  tags: string[];
  externallyValidated: boolean;
  slaDeadline?: string;
  slaPriority?: string;
}

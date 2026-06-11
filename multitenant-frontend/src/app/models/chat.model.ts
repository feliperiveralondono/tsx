export interface WhatsAppMessage {
  id: string;
  tenantId: string;
  chatId: string;
  fromNumber: string;
  toNumber: string;
  content: string;
  mediaUrl: string | null;
  mediaType: string | null;
  mediaMimeType: string | null;
  direction: 'INBOUND' | 'OUTBOUND';
  status: 'RECEIVED' | 'READ' | 'FAILED';
  agentId: string | null;
  waMessageId: string;
  createdAt: string;
  readAt: string | null;
}

export interface ChatSession {
  id: string;
  tenantId: string;
  chatId: string;
  customerPhone: string;
  customerName: string;
  assignedTo: string | null;
  status: 'ACTIVE' | 'RESOLVED' | 'PENDING';
  lastMessageAt: string;
  lastMessagePreview: string;
  unreadCount: number;
  agentsReading: string[];
}

export interface WhatsAppEvent {
  type: string;
  tenantId: string;
  chatId: string;
  messageId: string;
  fromNumber: string;
  content: string;
  mediaUrl: string | null;
  mediaType: string | null;
  direction: string;
  customerName: string;
  timestamp: number;
}

export interface PresenceEvent {
  tenantId: string;
  chatId: string;
  agentId: string;
  type: 'JOINED' | 'LEFT';
  timestamp: number;
}

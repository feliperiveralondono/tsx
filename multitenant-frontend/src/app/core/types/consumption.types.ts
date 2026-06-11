export type ConsumptionChannel =
  | 'EMAIL'
  | 'WHATSAPP'
  | 'PUSH_NOTIFICATION'
  | 'STORAGE_S3';

export type DateRangePreset =
  | 'TODAY'
  | 'LAST_7_DAYS'
  | 'LAST_30_DAYS'
  | 'THIS_MONTH'
  | 'LAST_MONTH'
  | 'CUSTOM';

export interface PlatformConsumptionSummary {
  period: { from: string; to: string };
  totalEmails: number;
  totalWhatsappChats: number;
  totalPushNotifications: number;
  storageUsedBytes: number;
  storageTotalQuotaBytes: number;
  storageUsedPercent: number;
  activeTenantsCount: number;
  totalTenantsCount: number;
}

export interface ConsumptionDataPoint {
  date: string;
  value: number;
}

export interface ChannelTimeSeries {
  channel: ConsumptionChannel;
  dataPoints: ConsumptionDataPoint[];
  total: number;
  trend: number;
}

export interface TenantQuota {
  channel: ConsumptionChannel;
  limitPerMonth: number;
  alertThresholdPercent: number;
  isEnabled: boolean;
}

export interface TenantConsumptionDetail {
  tenantId: string;
  tenantName: string;
  tenantLogoUrl?: string;
  plan: 'BASIC' | 'PRO' | 'ENTERPRISE';
  isActive: boolean;
  emailsSent: number;
  emailsQuota: number;
  whatsappChats: number;
  whatsappQuota: number;
  pushNotifications: number;
  pushQuota: number;
  storageUsedBytes: number;
  storageQuotaBytes: number;
  storageUsedPercent: number;
  quotaStatus: 'OK' | 'WARNING' | 'EXCEEDED';
  lastActivityAt: string;
  quotas: TenantQuota[];
}

export interface UpdateTenantQuotaRequest {
  tenantId: string;
  quotas: TenantQuota[];
}

export interface ConsumptionFilters {
  preset: DateRangePreset;
  customFrom?: Date;
  customTo?: Date;
  tenantId?: string | null;
  channels: ConsumptionChannel[];
}

export interface ConsumptionDashboardResponse {
  summary: PlatformConsumptionSummary;
  timeSeries: ChannelTimeSeries[];
  tenants: TenantConsumptionDetail[];
  generatedAt: string;
}

import type {
  ConsumptionChannel,
  ConsumptionDashboardResponse,
  ConsumptionDataPoint,
  ConsumptionFilters,
  PlatformConsumptionSummary,
  TenantConsumptionDetail,
  ChannelTimeSeries,
  TenantQuota,
} from '../types/consumption.types';

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function addMonths(date: Date, months: number): Date {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}

const REAL_TENANTS = [
  { id: 'tenant-tsx', name: 'TSX Technologies', plan: 'ENTERPRISE' as const, baseDailyEmails: 800, baseDailyWhatsapp: 200, baseDailyPush: 4000, baseStorageGB: 30, storageQuotaGB: 100 },
  { id: 'tenant-softlond', name: 'Softlond', plan: 'PRO' as const, baseDailyEmails: 300, baseDailyWhatsapp: 80, baseDailyPush: 1200, baseStorageGB: 8, storageQuotaGB: 30 },
  { id: 'tenant-thurni', name: 'Thurni', plan: 'BASIC' as const, baseDailyEmails: 50, baseDailyWhatsapp: 10, baseDailyPush: 200, baseStorageGB: 1.5, storageQuotaGB: 10 },
];

const PAST_MONTHS = 4;
const TODAY = new Date();
const START_DATE = addMonths(TODAY, -PAST_MONTHS);

function buildHistoricalTimeSeries(channel: ConsumptionChannel, baseMin: number, baseMax: number, days: number): ConsumptionDataPoint[] {
  const points: ConsumptionDataPoint[] = [];
  const totalDays = Math.max(days, Math.ceil((TODAY.getTime() - START_DATE.getTime()) / (1000 * 60 * 60 * 24)));
  for (let i = 0; i < totalDays; i++) {
    const d = addDays(START_DATE, i);
    const day = d.getDay();
    const isWeekend = day === 0 || day === 6;
    const growthFactor = 1 + (i / totalDays) * 0.3;
    const base = randomInt(baseMin, baseMax);
    const value = Math.round(base * growthFactor * (isWeekend ? 0.35 : 1) * (1 + (Math.random() - 0.5) * 0.25));
    points.push({ date: isoDate(d), value });
  }
  return points;
}

function buildTenantHistory(tenant: typeof REAL_TENANTS[number]): TenantConsumptionDetail {
  const totalDays = Math.ceil((TODAY.getTime() - START_DATE.getTime()) / (1000 * 60 * 60 * 24));
  const emailsData = buildHistoricalTimeSeries('EMAIL', tenant.baseDailyEmails, Math.round(tenant.baseDailyEmails * 1.4), totalDays);
  const whatsappData = buildHistoricalTimeSeries('WHATSAPP', tenant.baseDailyWhatsapp, Math.round(tenant.baseDailyWhatsapp * 1.4), totalDays);
  const pushData = buildHistoricalTimeSeries('PUSH_NOTIFICATION', tenant.baseDailyPush, Math.round(tenant.baseDailyPush * 1.4), totalDays);

  const totalEmails = emailsData.reduce((a, p) => a + p.value, 0);
  const totalWhatsapp = whatsappData.reduce((a, p) => a + p.value, 0);
  const totalPush = pushData.reduce((a, p) => a + p.value, 0);

  const storageQuotaBytes = tenant.storageQuotaGB * 1024 * 1024 * 1024;
  const monthlyGrowthGB = tenant.baseStorageGB * 0.08;
  const monthsElapsed = PAST_MONTHS;
  const totalStorageGB = tenant.baseStorageGB + monthlyGrowthGB * monthsElapsed + Math.random() * 2;
  const storageUsedBytes = Math.round(totalStorageGB * 1024 * 1024 * 1024);
  const storageUsedPercent = Math.round((storageUsedBytes / storageQuotaBytes) * 100);

  const quotaStatus: 'OK' | 'WARNING' | 'EXCEEDED' =
    storageUsedPercent >= 100 ? 'EXCEEDED' :
    storageUsedPercent >= 75 ? 'WARNING' : 'OK';

  const storageQuotaGBValue = tenant.storageQuotaGB;

  return {
    tenantId: tenant.id,
    tenantName: tenant.name,
    plan: tenant.plan,
    isActive: true,
    emailsSent: totalEmails,
    emailsQuota: Math.round(totalEmails * 1.3),
    whatsappChats: totalWhatsapp,
    whatsappQuota: Math.round(totalWhatsapp * 1.3),
    pushNotifications: totalPush,
    pushQuota: Math.round(totalPush * 1.3),
    storageUsedBytes,
    storageQuotaBytes,
    storageUsedPercent,
    quotaStatus,
    lastActivityAt: new Date().toISOString(),
    quotas: [
      { channel: 'EMAIL', limitPerMonth: Math.round(tenant.baseDailyEmails * 30 * 1.5), alertThresholdPercent: 80, isEnabled: true },
      { channel: 'WHATSAPP', limitPerMonth: Math.round(tenant.baseDailyWhatsapp * 30 * 1.5), alertThresholdPercent: 80, isEnabled: true },
      { channel: 'PUSH_NOTIFICATION', limitPerMonth: Math.round(tenant.baseDailyPush * 30 * 1.5), alertThresholdPercent: 80, isEnabled: true },
      { channel: 'STORAGE_S3', limitPerMonth: storageQuotaGBValue, alertThresholdPercent: 80, isEnabled: true },
    ],
  };
}

function buildAllTimeSeries(days: number): ChannelTimeSeries[] {
  const channels: { channel: ConsumptionChannel; baseMin: number; baseMax: number }[] = [
    { channel: 'EMAIL', baseMin: 800, baseMax: 2000 },
    { channel: 'WHATSAPP', baseMin: 100, baseMax: 400 },
    { channel: 'PUSH_NOTIFICATION', baseMin: 2000, baseMax: 6000 },
    { channel: 'STORAGE_S3', baseMin: 5, baseMax: 30 },
  ];

  const totalDays = Math.max(days, Math.ceil((TODAY.getTime() - START_DATE.getTime()) / (1000 * 60 * 60 * 24)));

  return channels.map(c => {
    const dataPoints = buildHistoricalTimeSeries(c.channel, c.baseMin, c.baseMax, totalDays);
    const total = dataPoints.reduce((a, p) => a + p.value, 0);
    const half = Math.floor(dataPoints.length / 2);
    const firstHalf = dataPoints.slice(0, half).reduce((a, p) => a + p.value, 0);
    const secondHalf = dataPoints.slice(half).reduce((a, p) => a + p.value, 0);
    const trend = firstHalf > 0 ? Math.round(((secondHalf - firstHalf) / firstHalf) * 1000) / 10 : 0;
    return { channel: c.channel, dataPoints, total, trend };
  });
}

const cachedTenants = REAL_TENANTS.map(t => buildTenantHistory(t));

export function generateMockDashboard(filters: ConsumptionFilters): ConsumptionDashboardResponse {
  const days = filters.preset === 'TODAY' ? 1
    : filters.preset === 'LAST_7_DAYS' ? 7
    : filters.preset === 'LAST_30_DAYS' ? 30
    : filters.preset === 'THIS_MONTH' ? TODAY.getDate()
    : 30;

  let filteredTenants = cachedTenants;
  if (filters.tenantId) {
    filteredTenants = cachedTenants.filter(t => t.tenantId === filters.tenantId);
  }

  const channels = filters.channels.length > 0 ? filters.channels : ['EMAIL', 'WHATSAPP', 'PUSH_NOTIFICATION', 'STORAGE_S3'] as ConsumptionChannel[];
  const allTimeSeries = buildAllTimeSeries(days);
  const timeSeries = allTimeSeries.filter(ts => channels.includes(ts.channel));

  const storageTotalQuotaBytes = filteredTenants.reduce((acc, t) => acc + t.storageQuotaBytes, 0);
  const storageUsedBytes = filteredTenants.reduce((acc, t) => acc + t.storageUsedBytes, 0);

  const summary: PlatformConsumptionSummary = {
    period: { from: isoDate(START_DATE), to: isoDate(TODAY) },
    totalEmails: filteredTenants.reduce((acc, t) => acc + t.emailsSent, 0),
    totalWhatsappChats: filteredTenants.reduce((acc, t) => acc + t.whatsappChats, 0),
    totalPushNotifications: filteredTenants.reduce((acc, t) => acc + t.pushNotifications, 0),
    storageUsedBytes,
    storageTotalQuotaBytes,
    storageUsedPercent: storageTotalQuotaBytes > 0 ? Math.round((storageUsedBytes / storageTotalQuotaBytes) * 100) : 0,
    activeTenantsCount: filteredTenants.filter(t => t.isActive).length,
    totalTenantsCount: filteredTenants.length,
  };

  return { summary, timeSeries, tenants: filteredTenants, generatedAt: TODAY.toISOString() };
}

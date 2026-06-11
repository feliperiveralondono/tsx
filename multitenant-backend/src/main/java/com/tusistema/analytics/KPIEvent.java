package com.tusistema.analytics;

public record KPIEvent(
    String type,
    double value,
    String tenantId,
    long timestamp
) {

    public static KPIEvent mttr(double hours, String tenantId) {
        return new KPIEvent("MTTR_UPDATE", hours, tenantId, System.currentTimeMillis());
    }

    public static KPIEvent sla(double percent, String tenantId) {
        return new KPIEvent("SLA_UPDATE", percent, tenantId, System.currentTimeMillis());
    }

    public static KPIEvent csat(double score, String tenantId) {
        return new KPIEvent("CSAT_UPDATE", score, tenantId, System.currentTimeMillis());
    }
}

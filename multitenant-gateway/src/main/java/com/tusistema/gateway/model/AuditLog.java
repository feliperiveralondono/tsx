package com.tusistema.gateway.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document("audit_logs")
public record AuditLog(
    @Id String id,
    String sourceIp,
    String tenantId,
    String method,
    String path,
    int statusCode,
    long responseTimeMs,
    Instant timestamp
) {

    public static AuditLog create(String sourceIp, String tenantId, String method,
                                   String path, int statusCode, long responseTimeMs) {
        return new AuditLog(null, sourceIp, tenantId, method, path,
                statusCode, responseTimeMs, Instant.now());
    }
}

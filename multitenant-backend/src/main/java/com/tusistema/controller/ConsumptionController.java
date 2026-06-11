package com.tusistema.controller;

import com.tusistema.model.TenantRecord;
import com.tusistema.service.LegacyTenantService;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.core.io.buffer.DefaultDataBufferFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/v1/admin/consumption")
public class ConsumptionController {

    private final DatabaseClient databaseClient;
    private final LegacyTenantService tenantService;

    public ConsumptionController(DatabaseClient databaseClient, LegacyTenantService tenantService) {
        this.databaseClient = databaseClient;
        this.tenantService = tenantService;
    }

    @GetMapping
    public Mono<Map<String, Object>> getDashboard(
            @RequestParam(defaultValue = "THIS_MONTH") String preset,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false) String tenantId,
            @RequestParam(required = false) String channels) {

        return getAllTenantsWithData(tenantId)
                .collectList()
                .map(tenants -> {
                    long totalStorageUsed = tenants.stream().mapToLong(t -> t.storageUsedBytes()).sum();
                    long totalStorageQuota = tenants.stream().mapToLong(t -> t.storageQuotaBytes()).sum();

                    List<Map<String, Object>> tenantDetails = tenants.stream()
                            .map(t -> buildTenantDetail(t))
                            .toList();

                    Map<String, Object> summary = new HashMap<>();
                    summary.put("period", Map.of(
                            "from", from != null ? from : LocalDate.now().withDayOfMonth(1).toString(),
                            "to", to != null ? to : LocalDate.now().toString()
                    ));
                    long totalEmails = tenants.stream().mapToLong(t -> t.emailSentCount() != null ? t.emailSentCount() : 0L).sum();
                    summary.put("totalEmails", totalEmails);
                    summary.put("totalWhatsappChats", 0);
                    summary.put("totalPushNotifications", 0);
                    summary.put("storageUsedBytes", totalStorageUsed);
                    summary.put("storageTotalQuotaBytes", totalStorageQuota);
                    summary.put("storageUsedPercent", totalStorageQuota > 0
                            ? Math.round((double) totalStorageUsed / totalStorageQuota * 100) : 0);
                    summary.put("activeTenantsCount", tenants.stream().filter(t -> t.status() != null
                            && t.status().name().equals("ACTIVE")).count());
                    summary.put("totalTenantsCount", tenants.size());

                    Map<String, Object> response = new HashMap<>();
                    response.put("summary", summary);
                    response.put("timeSeries", buildTimeSeries());
                    response.put("tenants", tenantDetails);
                    response.put("generatedAt", LocalDateTime.now().toString());
                    return response;
                });
    }

    @PatchMapping("/quotas")
    public Mono<Map<String, Object>> updateQuotas(@RequestBody Map<String, Object> body) {
        String tenantId = (String) body.get("tenantId");
        List<Map<String, Object>> quotas = (List<Map<String, Object>>) body.get("quotas");
        if (tenantId == null || quotas == null) {
            return Mono.error(new IllegalArgumentException("tenantId and quotas are required"));
        }

        return tenantService.findBySlug(tenantId)
                .flatMap(record -> {
                    Long storageQuota = record.storageQuotaBytes();
                    for (Map<String, Object> q : quotas) {
                        if ("STORAGE_S3".equals(q.get("channel"))) {
                            Object limit = q.get("limitPerMonth");
                            if (limit instanceof Number n) {
                                storageQuota = n.longValue();
                            }
                        }
                    }
                    Long finalStorageQuota = storageQuota;
                    return databaseClient.sql(
                            "UPDATE public.tenants SET storage_quota_bytes = :quota WHERE tenant_id = :tenantId"
                    )
                    .bind("quota", storageQuota)
                    .bind("tenantId", tenantId)
                    .fetch()
                    .rowsUpdated()
                    .then(tenantService.findBySlug(tenantId))
                    .map(updated -> {
                        Map<String, Object> detail = buildTenantDetail(updated);
                        detail.put("quotas", quotas);
                        return detail;
                    });
                });
    }

    @GetMapping("/export")
    public Mono<Void> exportReport(
            @RequestParam(defaultValue = "CSV") String format,
            @RequestParam(defaultValue = "THIS_MONTH") String preset,
            @RequestParam(required = false) String tenantId,
            ServerHttpResponse response) {

        response.getHeaders().set(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=consumption.csv");
        response.getHeaders().setContentType(MediaType.parseMediaType("text/csv;charset=UTF-8"));

        return getAllTenantsWithData(tenantId)
                .collectList()
                .map(tenants -> {
                    StringBuilder csv = new StringBuilder("Tenant,Emails,WhatsApp,Push,StorageGB,Status\n");
                    for (TenantRecord t : tenants) {
                        String status = t.storageQuotaBytes() > 0
                                && (double) t.storageUsedBytes() / t.storageQuotaBytes() > 0.9 ? "WARNING" : "OK";
                        double storageGb = t.storageUsedBytes() / (1024.0 * 1024.0 * 1024.0);
                        long emailCount = t.emailSentCount() != null ? t.emailSentCount() : 0;
                        csv.append(t.nombre()).append(",").append(emailCount).append(",0,0,")
                                .append(String.format("%.2f", storageGb)).append(",")
                                .append(status).append("\n");
                    }
                    return csv.toString().getBytes();
                })
                .flatMap(bytes -> {
                    DataBuffer buffer = new DefaultDataBufferFactory().wrap(bytes);
                    return response.writeWith(Mono.just(buffer));
                });
    }

    private Flux<TenantRecord> getAllTenantsWithData(String tenantId) {
        if (tenantId != null && !tenantId.isBlank()) {
            return tenantService.findBySlug(tenantId).flux();
        }
        return tenantService.getAllTenants();
    }

    private Map<String, Object> buildTenantDetail(TenantRecord t) {
        double usagePercent = t.storageQuotaBytes() > 0
                ? Math.round((double) t.storageUsedBytes() / t.storageQuotaBytes() * 100) : 0;
        String quotaStatus = usagePercent > 90 ? "EXCEEDED" : usagePercent > 75 ? "WARNING" : "OK";

        Map<String, Object> detail = new LinkedHashMap<>();
        detail.put("tenantId", t.tenantId());
        detail.put("tenantName", t.nombre());
        detail.put("tenantLogoUrl", t.logoUrl());
        detail.put("plan", "PRO");
        detail.put("isActive", t.status() != null && t.status().name().equals("ACTIVE"));
        detail.put("emailsSent", t.emailSentCount() != null ? t.emailSentCount() : 0);
        detail.put("emailsQuota", t.emailQuota() != null ? t.emailQuota() : 10000);
        detail.put("whatsappChats", 0);
        detail.put("whatsappQuota", 0);
        detail.put("pushNotifications", 0);
        detail.put("pushQuota", 0);
        detail.put("storageUsedBytes", t.storageUsedBytes());
        detail.put("storageQuotaBytes", t.storageQuotaBytes());
        detail.put("storageUsedPercent", (int) usagePercent);
        detail.put("quotaStatus", quotaStatus);
        detail.put("lastActivityAt", LocalDateTime.now().toString());
        detail.put("quotas", List.of(
                Map.of("channel", "EMAIL", "limitPerMonth", t.emailQuota() != null ? t.emailQuota() : 10000, "alertThresholdPercent", 80, "isEnabled", true),
                Map.of("channel", "WHATSAPP", "limitPerMonth", 0, "alertThresholdPercent", 80, "isEnabled", false),
                Map.of("channel", "PUSH_NOTIFICATION", "limitPerMonth", 0, "alertThresholdPercent", 80, "isEnabled", false),
                Map.of("channel", "STORAGE_S3", "limitPerMonth", t.storageQuotaBytes(), "alertThresholdPercent", 80, "isEnabled", true)
        ));
        return detail;
    }

    private List<Map<String, Object>> buildTimeSeries() {
        List<Map<String, Object>> series = new ArrayList<>();
        String[] channels = {"EMAIL", "WHATSAPP", "PUSH_NOTIFICATION", "STORAGE_S3"};
        for (String ch : channels) {
            Map<String, Object> entry = new LinkedHashMap<>();
            entry.put("channel", ch);
            entry.put("dataPoints", List.of());
            entry.put("total", 0);
            entry.put("trend", 0);
            series.add(entry);
        }
        return series;
    }
}

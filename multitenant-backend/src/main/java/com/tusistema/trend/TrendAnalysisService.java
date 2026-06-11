package com.tusistema.trend;

import com.tusistema.trend.ClusteringService.ClusterResult;
import com.tusistema.trend.ClusteringService.TicketRecord;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class TrendAnalysisService {

    private static final Logger log = LoggerFactory.getLogger(TrendAnalysisService.class);

    private final DatabaseClient databaseClient;
    private final ClusteringService clusteringService;
    private final TrendSnapshotRepository snapshotRepository;
    private final TrendClusterRepository clusterRepository;
    private final TrendAlertRepository alertRepository;
    private final TrendWebSocketHandler webSocketHandler;

    public TrendAnalysisService(DatabaseClient databaseClient,
                                 ClusteringService clusteringService,
                                 TrendSnapshotRepository snapshotRepository,
                                 TrendClusterRepository clusterRepository,
                                 TrendAlertRepository alertRepository,
                                 TrendWebSocketHandler webSocketHandler) {
        this.databaseClient = databaseClient;
        this.clusteringService = clusteringService;
        this.snapshotRepository = snapshotRepository;
        this.clusterRepository = clusterRepository;
        this.alertRepository = alertRepository;
        this.webSocketHandler = webSocketHandler;
    }

    public Mono<Void> analyzeTenant(String tenantId) {
        String schema = "tenant_" + tenantId;
        LocalDate today = LocalDate.now();
        LocalDate weekAgo = today.minusDays(7);

        log.info("Starting trend analysis for tenant: {}", tenantId);

        return buildHeatmap(tenantId, schema, today)
                .flatMap(heatmap -> {
                    TrendSnapshot snapshot = new TrendSnapshot(
                            null, tenantId, today, heatmap);
                    return snapshotRepository.save(snapshot);
                })
                .then(analyzeClusters(tenantId, schema, today))
                .then();
    }

    private Mono<Map<String, Map<String, Integer>>> buildHeatmap(
            String tenantId, String schema, LocalDate date) {
        String[] timeSlots = {"00-06", "06-12", "12-18", "18-24"};
        String[] priorities = {"CRITICAL", "HIGH", "MEDIUM", "LOW"};

        return databaseClient.sql("""
                SELECT priority,
                       FLOOR(EXTRACT(HOUR FROM created_at) / 6) * 6 AS slot,
                       COUNT(*) AS cnt
                FROM %s.tickets
                WHERE DATE(created_at) = :date
                  AND status = 'CLOSED'
                GROUP BY priority, slot
                """.formatted(schema))
                .bind("date", date)
                .fetch()
                .all()
                .collectList()
                .map(rows -> {
                    Map<String, Map<String, Integer>> heatmap = new HashMap<>();
                    for (String p : priorities) {
                        Map<String, Integer> slots = new HashMap<>();
                        for (String s : timeSlots) slots.put(s, 0);
                        heatmap.put(p, slots);
                    }
                    for (var row : rows) {
                        String p = (String) row.get("priority");
                        Number slotNum = (Number) row.get("slot");
                        Number cnt = (Number) row.get("cnt");
                        String slotKey = String.format("%02d-%02d",
                                slotNum.intValue(), slotNum.intValue() + 6);
                        if (heatmap.containsKey(p) && heatmap.get(p).containsKey(slotKey)) {
                            heatmap.get(p).put(slotKey, cnt.intValue());
                        }
                    }
                    return heatmap;
                });
    }

    private Mono<Void> analyzeClusters(String tenantId, String schema, LocalDate today) {
        LocalDate last24h = today.minusDays(1);

        return databaseClient.sql("""
                SELECT id, title, created_at
                FROM %s.tickets
                WHERE status = 'CLOSED'
                  AND created_at >= :since
                """.formatted(schema))
                .bind("since", last24h.atStartOfDay())
                .fetch()
                .all()
                .collectList()
                .flatMap(rows -> {
                    List<TicketRecord> tickets = rows.stream()
                            .map(r -> new TicketRecord(
                                    (String) r.get("title"),
                                    ((Number) r.get("id")).longValue()))
                            .toList();

                    if (tickets.size() < 3) {
                        log.info("Not enough tickets for clustering (tenant: {}): {}",
                                tenantId, tickets.size());
                        return Mono.empty();
                    }

                    return clusteringService.cluster(tickets)
                            .flatMap(clusters -> processClusters(tenantId, today, clusters));
                });
    }

    private Mono<Void> processClusters(String tenantId, LocalDate today,
                                        List<ClusterResult> clusters) {
        if (clusters.isEmpty()) return Mono.empty();

        return Flux.fromIterable(clusters)
                .flatMap(cluster -> {
                    LocalDate weekAgo = today.minusDays(7);

                    TrendCluster doc = new TrendCluster(
                            null, tenantId, cluster.topic(), cluster.keywords(),
                            cluster.ticketIds(), cluster.count(),
                            today.minusDays(1), today, 0, false
                    );

                    return clusterRepository.save(doc)
                            .flatMap(saved -> checkAlert(tenantId, saved));
                })
                .then();
    }

    private Mono<Void> checkAlert(String tenantId, TrendCluster current) {
        LocalDate since = current.periodStart().minusDays(7);

        return clusterRepository.findByTenantIdAndPeriodEndAfter(tenantId, since)
                .filter(c -> c.topic().equals(current.topic()))
                .collectList()
                .flatMap(historical -> {
                    if (historical.isEmpty()) return Mono.empty();

                    double avgCount = historical.stream()
                            .mapToInt(TrendCluster::count)
                            .average()
                            .orElse(0);

                    if (avgCount <= 0) return Mono.empty();

                    double growth = ((double) current.count() - avgCount) / avgCount * 100;

                    if (growth >= 20) {
                        TrendAlert alert = new TrendAlert(
                                null, tenantId, current.id(), current.topic(),
                                growth, (int) avgCount, current.count(),
                                String.format("Posible Problema Crítico: '%s' creció %.0f%% (promedio: %d, actual: %d)",
                                        current.topic(), growth, (int) avgCount, current.count()),
                                "CRITICAL", Instant.now(), false
                        );

                        return alertRepository.save(alert)
                                .doOnSuccess(a -> {
                                    log.warn("TREND ALERT: tenant={}, topic={}, growth={}%",
                                            tenantId, current.topic(), Math.round(growth));
                                    webSocketHandler.emit(a);
                                })
                                .then();
                    }

                    return Mono.empty();
                });
    }
}

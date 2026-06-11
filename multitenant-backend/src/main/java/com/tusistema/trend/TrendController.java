package com.tusistema.trend;

import com.tusistema.config.TenantContext;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/trends")
public class TrendController {

    private final TrendSnapshotRepository snapshotRepository;
    private final TrendClusterRepository clusterRepository;
    private final TrendAlertRepository alertRepository;
    private final TrendAnalysisService analysisService;

    public TrendController(TrendSnapshotRepository snapshotRepository,
                            TrendClusterRepository clusterRepository,
                            TrendAlertRepository alertRepository,
                            TrendAnalysisService analysisService) {
        this.snapshotRepository = snapshotRepository;
        this.clusterRepository = clusterRepository;
        this.alertRepository = alertRepository;
        this.analysisService = analysisService;
    }

    @GetMapping("/heatmap")
    public Mono<Map<String, Object>> getHeatmap() {
        return TenantContext.getTenantId()
                .defaultIfEmpty("demo")
                .flatMap(tenantId -> {
                    LocalDate today = LocalDate.now();
                    LocalDate weekAgo = today.minusDays(7);

                    return snapshotRepository
                            .findByTenantIdAndDateBetweenOrderByDateAsc(tenantId, weekAgo, today)
                            .collectList()
                            .map(snapshots -> {
                                Map<String, Map<String, Integer>> aggregated = new LinkedHashMap<>();
                                String[] priorities = {"CRITICAL", "HIGH", "MEDIUM", "LOW"};
                                String[] slots = {"00-06", "06-12", "12-18", "18-24"};

                                for (String p : priorities) {
                                    Map<String, Integer> slotMap = new LinkedHashMap<>();
                                    for (String s : slots) slotMap.put(s, 0);
                                    aggregated.put(p, slotMap);
                                }

                                for (var snap : snapshots) {
                                    for (var entry : snap.heatmap().entrySet()) {
                                        for (var slot : entry.getValue().entrySet()) {
                                            aggregated.get(entry.getKey())
                                                    .merge(slot.getKey(), slot.getValue(), Integer::sum);
                                        }
                                    }
                                }

                                return Map.<String, Object>of(
                                        "heatmap", aggregated,
                                        "periodStart", weekAgo.toString(),
                                        "periodEnd", today.toString()
                                );
                            });
                });
    }

    @GetMapping("/clusters")
    public Flux<Map<String, Object>> getClusters() {
        return TenantContext.getTenantId()
                .defaultIfEmpty("demo")
                .flatMapMany(tenantId -> {
                    LocalDate since = LocalDate.now().minusDays(7);
                    return clusterRepository.findByTenantIdAndPeriodEndAfter(tenantId, since)
                            .map(c -> Map.<String, Object>of(
                                    "id", c.id(),
                                    "topic", c.topic(),
                                    "count", c.count(),
                                    "keywords", c.keywords(),
                                    "alertTriggered", c.alertTriggered()
                            ));
                });
    }

    @GetMapping("/alerts")
    public Flux<Map<String, Object>> getAlerts() {
        return TenantContext.getTenantId()
                .defaultIfEmpty("demo")
                .flatMapMany(tenantId ->
                        alertRepository.findByTenantIdOrderByCreatedAtDesc(tenantId)
                                .map(a -> Map.<String, Object>of(
                                        "id", a.id(),
                                        "clusterTopic", a.clusterTopic(),
                                        "growthPercent", a.growthPercent(),
                                        "avgCount", a.avgCount(),
                                        "currentCount", a.currentCount(),
                                        "message", a.message(),
                                        "severity", a.severity(),
                                        "createdAt", a.createdAt().toString(),
                                        "acknowledged", a.acknowledged()
                                ))
                );
    }

    @PostMapping("/analyze")
    public Mono<String> triggerAnalysis() {
        return TenantContext.getTenantId()
                .defaultIfEmpty("demo")
                .flatMap(tenantId ->
                        analysisService.analyzeTenant(tenantId)
                                .thenReturn("Analysis triggered for tenant: " + tenantId));
    }

    @GetMapping(value = "/report", produces = MediaType.APPLICATION_JSON_VALUE)
    public Mono<Map<String, Object>> getWeeklyReport() {
        return TenantContext.getTenantId()
                .defaultIfEmpty("demo")
                .flatMap(tenantId -> {
                    LocalDate today = LocalDate.now();
                    LocalDate weekAgo = today.minusDays(7);

                    Mono<List<TrendCluster>> clusters = clusterRepository
                            .findByTenantIdAndPeriodEndAfter(tenantId, weekAgo)
                            .collectList();

                    Mono<List<TrendAlert>> alerts = alertRepository
                            .findByTenantIdOrderByCreatedAtDesc(tenantId)
                            .collectList();

                    return Mono.zip(clusters, alerts)
                            .map(tuple -> {
                                var clist = tuple.getT1();
                                var alist = tuple.getT2();

                                List<Map<String, Object>> top5 = clist.stream()
                                        .sorted(Comparator.comparingInt(TrendCluster::count).reversed())
                                        .limit(5)
                                        .map(c -> Map.<String, Object>of(
                                                "topic", c.topic(),
                                                "count", c.count(),
                                                "keywords", c.keywords(),
                                                "alertTriggered", c.alertTriggered()
                                        ))
                                        .toList();

                                return Map.<String, Object>of(
                                        "tenantId", tenantId,
                                        "periodStart", weekAgo.toString(),
                                        "periodEnd", today.toString(),
                                        "generatedAt", java.time.Instant.now().toString(),
                                        "topRecurring", top5,
                                        "totalClusters", clist.size(),
                                        "activeAlerts", alist.stream()
                                                .filter(a -> !a.acknowledged()).count()
                                );
                            });
                });
    }
}

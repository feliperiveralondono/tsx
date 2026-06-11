package com.tusistema.service;

import com.tusistema.model.TenantRecord;
import com.tusistema.repository.TenantRepository;
import org.springframework.data.mongodb.core.ReactiveMongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class DatabaseStatsService {

    private final DatabaseClient databaseClient;
    private final ReactiveMongoTemplate mongoTemplate;
    private final TenantRepository tenantRepository;

    private static final List<String> MONGO_COLLECTIONS = List.of(
        "chat_sessions", "whatsapp_messages", "satisfaction_surveys",
        "trend_snapshots", "trend_clusters", "trend_alerts"
    );

    public DatabaseStatsService(DatabaseClient databaseClient, ReactiveMongoTemplate mongoTemplate,
                                TenantRepository tenantRepository) {
        this.databaseClient = databaseClient;
        this.mongoTemplate = mongoTemplate;
        this.tenantRepository = tenantRepository;
    }

    public record TenantDbSize(String tenantId, String schema, long pgSizeBytes, long mongoDocCount) {}

    public Mono<List<TenantDbSize>> getPerTenantSizes() {
        return tenantRepository.findAll()
            .collectList()
            .flatMap(tenants -> {
                if (tenants.isEmpty()) return Mono.just(List.of());
                Set<String> allTenantIds = tenants.stream().map(TenantRecord::tenantId).collect(Collectors.toSet());
                return Mono.zip(getPerSchemaPgSizes(), getPerTenantMongoCounts(allTenantIds))
                    .map(tuple -> {
                        Map<String, Long> pg = tuple.getT1();
                        Map<String, Long> mongo = tuple.getT2();
                        return tenants.stream().map(t -> new TenantDbSize(
                            t.tenantId(), t.schema(),
                            pg.getOrDefault(t.schema(), 0L),
                            mongo.getOrDefault(t.tenantId(), 0L)
                        )).toList();
                    });
            });
    }

    private Mono<Map<String, Long>> getPerSchemaPgSizes() {
        return databaseClient.sql(
                "SELECT schemaname, COALESCE(SUM(pg_total_relation_size(quote_ident(schemaname) || '.' || quote_ident(tablename))), 0) AS total_bytes " +
                "FROM pg_tables WHERE schemaname NOT IN ('pg_catalog', 'information_schema', 'public') " +
                "GROUP BY schemaname"
            )
            .fetch().all()
            .reduce(new HashMap<>(), (acc, row) -> {
                String schema = (String) row.get("schemaname");
                Object raw = row.get("total_bytes");
                acc.put(schema, raw instanceof Number n ? n.longValue() : 0L);
                return acc;
            });
    }

    private Mono<Map<String, Long>> getPerTenantMongoCounts(Set<String> tenantIds) {
        if (tenantIds.isEmpty()) return Mono.just(Map.of());
        return Flux.fromIterable(MONGO_COLLECTIONS)
            .flatMap(collection -> {
                Aggregation agg = Aggregation.newAggregation(
                    Aggregation.match(Criteria.where("tenantId").in(tenantIds)),
                    Aggregation.group("tenantId").count().as("count")
                );
                return mongoTemplate.aggregate(agg, collection, org.bson.Document.class);
            })
            .reduce(new HashMap<>(), (acc, doc) -> {
                String tenantId = doc.getString("_id");
                if (tenantId != null) {
                    Number count = doc.get("count", Number.class);
                    acc.merge(tenantId, count != null ? count.longValue() : 0L, Long::sum);
                }
                return acc;
            });
    }

    public Mono<Map<String, Object>> getStats() {
        return Mono.zip(getPostgresStats(), getMongoStats())
            .map(tuple -> {
                Map<String, Object> result = new HashMap<>();
                result.put("postgres", tuple.getT1());
                result.put("mongodb", tuple.getT2());
                return result;
            });
    }

    private Mono<Map<String, Object>> getPostgresStats() {
        return databaseClient.sql("SELECT pg_database_size(current_database()) AS size_bytes")
            .fetch().first()
            .map(row -> {
                Map<String, Object> stats = new HashMap<>();
                Object raw = row.get("size_bytes");
                stats.put("sizeBytes", raw instanceof Number n ? n.longValue() : 0L);
                return stats;
            })
            .onErrorResume(e -> {
                Map<String, Object> err = new HashMap<>();
                err.put("error", e.getMessage());
                return Mono.just(err);
            });
    }

    private Mono<Map<String, Object>> getMongoStats() {
        return mongoTemplate.executeCommand("{ dbStats: 1 }")
            .map(doc -> {
                Map<String, Object> stats = new HashMap<>();
                stats.put("sizeBytes", toLong(doc.get("dataSize")));
                stats.put("storageSizeBytes", toLong(doc.get("storageSize")));
                stats.put("collections", doc.getInteger("collections"));
                stats.put("documents", toLong(doc.get("objects")));
                return stats;
            })
            .onErrorResume(e -> {
                Map<String, Object> err = new HashMap<>();
                err.put("error", e.getMessage());
                return Mono.just(err);
            });
    }

    private long toLong(Object value) {
        if (value instanceof Number n) return n.longValue();
        return 0L;
    }
}

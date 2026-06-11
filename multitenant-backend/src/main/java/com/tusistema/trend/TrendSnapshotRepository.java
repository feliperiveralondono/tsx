package com.tusistema.trend;

import org.springframework.data.mongodb.repository.ReactiveMongoRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.LocalDate;

@Repository
public interface TrendSnapshotRepository extends ReactiveMongoRepository<TrendSnapshot, String> {
    Flux<TrendSnapshot> findByTenantIdAndDateBetweenOrderByDateAsc(String tenantId, LocalDate from, LocalDate to);
    Mono<TrendSnapshot> findTopByTenantIdOrderByDateDesc(String tenantId);
}

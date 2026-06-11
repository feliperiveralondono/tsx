package com.tusistema.trend;

import org.springframework.data.mongodb.repository.ReactiveMongoRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;

import java.time.LocalDate;

@Repository
public interface TrendClusterRepository extends ReactiveMongoRepository<TrendCluster, String> {
    Flux<TrendCluster> findByTenantIdAndPeriodEndAfter(String tenantId, LocalDate since);
    Flux<TrendCluster> findByTenantIdAndAlertTriggeredTrue(String tenantId);
}

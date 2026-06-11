package com.tusistema.trend;

import org.springframework.data.mongodb.repository.ReactiveMongoRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;

@Repository
public interface TrendAlertRepository extends ReactiveMongoRepository<TrendAlert, String> {
    Flux<TrendAlert> findByTenantIdOrderByCreatedAtDesc(String tenantId);
    Flux<TrendAlert> findByTenantIdAndSeverityAndAcknowledgedFalse(String tenantId, String severity);
}

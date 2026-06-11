package com.tusistema.integration;

import io.github.resilience4j.circuitbreaker.CircuitBreaker;
import io.github.resilience4j.circuitbreaker.CircuitBreakerRegistry;
import io.github.resilience4j.reactor.circuitbreaker.operator.CircuitBreakerOperator;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientRequestException;
import reactor.core.publisher.Mono;
import reactor.util.retry.Retry;

import java.time.Duration;

@Component
public class ThurniPayrollClient {

    private static final Logger log = LoggerFactory.getLogger(ThurniPayrollClient.class);

    private final WebClient webClient;
    private final CircuitBreaker circuitBreaker;

    public ThurniPayrollClient(ThurniIntegrationConfig config,
                                CircuitBreakerRegistry cbRegistry) {
        this.webClient = WebClient.builder()
                .baseUrl(config.getBaseUrl())
                .defaultHeader("Content-Type", "application/json")
                .build();
        this.circuitBreaker = cbRegistry.circuitBreaker("thurni-payroll");
    }

    public Mono<ExternalValidationResult> validateVacationDays(
            String tenantId, long userId, int requestedDays) {
        log.info("Validating vacation days for user={}, tenant={}, days={}",
                userId, tenantId, requestedDays);

        return webClient.get()
                .uri("/api/v1/payroll/users/{userId}/vacation-availability", userId)
                .header("X-Tenant-ID", tenantId)
                .retrieve()
                .bodyToMono(ExternalValidationResult.class)
                .transformDeferred(CircuitBreakerOperator.of(circuitBreaker))
                .retryWhen(Retry.backoff(3, Duration.ofSeconds(1))
                        .maxBackoff(Duration.ofSeconds(5))
                        .filter(throwable -> throwable instanceof WebClientRequestException)
                        .doBeforeRetry(rs -> log.warn("Retrying Thurni call (attempt {})",
                                rs.totalRetries() + 1)))
                .doOnSuccess(result -> {
                    if (result.approved()) {
                        log.info("Vacation PRE-APPROVED for user={}, days={}",
                                userId, requestedDays);
                    } else {
                        log.warn("Vacation DENIED for user={}: {}",
                                userId, result.message());
                    }
                })
                .doOnError(e -> log.error("Thurni validation failed for user={}: {}",
                        userId, e.getMessage()));
    }
}

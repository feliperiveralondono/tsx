package com.tusistema.integration;

import io.github.resilience4j.circuitbreaker.CircuitBreaker;
import io.github.resilience4j.circuitbreaker.CircuitBreakerRegistry;
import org.springframework.boot.actuate.health.Health;
import org.springframework.boot.actuate.health.ReactiveHealthIndicator;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Mono;

@Component
public class ThurniIntegrationHealthIndicator implements ReactiveHealthIndicator {

    private final CircuitBreaker circuitBreaker;

    public ThurniIntegrationHealthIndicator(CircuitBreakerRegistry cbRegistry) {
        this.circuitBreaker = cbRegistry.circuitBreaker("thurni-payroll");
    }

    @Override
    public Mono<Health> health() {
        CircuitBreaker.State state = circuitBreaker.getState();
        return switch (state) {
            case CLOSED -> Mono.just(Health.up()
                    .withDetail("circuitBreaker", "CLOSED")
                    .withDetail("service", "Thurni Payroll API")
                    .build());
            case HALF_OPEN -> Mono.just(Health.unknown()
                    .withDetail("circuitBreaker", "HALF_OPEN")
                    .withDetail("service", "Thurni Payroll API")
                    .build());
            case OPEN -> Mono.just(Health.down()
                    .withDetail("circuitBreaker", "OPEN")
                    .withDetail("service", "Thurni Payroll API")
                    .withDetail("fallback", "Tickets marked for manual validation")
                    .build());
            case FORCED_OPEN, DISABLED, METRICS_ONLY -> Mono.just(Health.outOfService()
                    .withDetail("circuitBreaker", state.name())
                    .withDetail("service", "Thurni Payroll API")
                    .build());
        };
    }
}

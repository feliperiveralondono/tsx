package com.tusistema.whatsapp.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Mono;

import java.time.Duration;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Component
public class WhatsAppRateLimiter {

    private final ConcurrentHashMap<String, RateWindow> windows = new ConcurrentHashMap<>();
    private final int maxPerSecond;

    public WhatsAppRateLimiter(@Value("${whatsapp.rate-limit.max-per-second:10}") int maxPerSecond) {
        this.maxPerSecond = maxPerSecond;
    }

    public Mono<Boolean> isAllowed(String tenantId) {
        long now = System.currentTimeMillis();
        RateWindow w = windows.compute(tenantId, (k, v) -> {
            if (v == null || now - v.resetAt > 1000) {
                return new RateWindow(new AtomicInteger(1), now);
            }
            v.count.incrementAndGet();
            return v;
        });
        return Mono.just(w.count.get() <= maxPerSecond);
    }

    private record RateWindow(AtomicInteger count, long resetAt) {}
}

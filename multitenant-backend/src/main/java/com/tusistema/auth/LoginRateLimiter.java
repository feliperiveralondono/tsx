package com.tusistema.auth;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedDeque;

@Component
public class LoginRateLimiter {

    private static final Logger log = LoggerFactory.getLogger(LoginRateLimiter.class);
    private static final int MAX_ATTEMPTS = 5;
    private static final long WINDOW_MS = 60_000;

    private final ConcurrentHashMap<String, Deque<Long>> attempts = new ConcurrentHashMap<>();

    public record RateLimitResult(boolean allowed, int retryAfterSeconds) {}

    public RateLimitResult tryAcquire(String ip, String tenantAlias) {
        String key = ip + ":" + tenantAlias;
        Deque<Long> deque = attempts.computeIfAbsent(key, k -> new ConcurrentLinkedDeque<>());

        synchronized (deque) {
            long now = System.currentTimeMillis();
            long cutoff = now - WINDOW_MS;

            while (!deque.isEmpty() && deque.peekFirst() < cutoff) {
                deque.pollFirst();
            }

            if (deque.size() >= MAX_ATTEMPTS) {
                long oldest = deque.peekFirst();
                int retryAfter = (int) ((WINDOW_MS - (now - oldest)) / 1000) + 1;
                log.warn("Rate limit exceeded for key={}. Retry after {}s. Current attempts: {}",
                        key, retryAfter, deque.size());
                return new RateLimitResult(false, retryAfter);
            }

            deque.addLast(now);
            return new RateLimitResult(true, 0);
        }
    }
}

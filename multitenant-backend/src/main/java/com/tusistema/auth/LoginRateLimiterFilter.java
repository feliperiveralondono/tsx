package com.tusistema.auth;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.core.io.buffer.DataBufferUtils;
import org.springframework.core.io.buffer.DefaultDataBufferFactory;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.http.server.reactive.ServerHttpRequestDecorator;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.ServerWebExchangeDecorator;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Map;

@Component
@Order(-200)
public class LoginRateLimiterFilter implements WebFilter {

    private static final Logger log = LoggerFactory.getLogger(LoginRateLimiterFilter.class);
    private static final String LOGIN_PATH = "/auth/login";
    private static final String X_FORWARDED_FOR = "X-Forwarded-For";

    private final LoginRateLimiter rateLimiter;
    private final ObjectMapper objectMapper;

    public LoginRateLimiterFilter(LoginRateLimiter rateLimiter, ObjectMapper objectMapper) {
        this.rateLimiter = rateLimiter;
        this.objectMapper = objectMapper;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        ServerHttpRequest request = exchange.getRequest();
        if (!(request.getMethod() == HttpMethod.POST && LOGIN_PATH.equals(request.getPath().value()))) {
            return chain.filter(exchange);
        }

        return readBodyAsBytes(exchange)
            .flatMap(bodyBytes -> {
                String tenantAlias = extractTenantAlias(bodyBytes);
                String clientIp = resolveClientIp(request);
                String key = clientIp + ":" + tenantAlias;

                LoginRateLimiter.RateLimitResult result = rateLimiter.tryAcquire(clientIp, tenantAlias);

                if (!result.allowed()) {
                    log.warn("Login rate limited: ip={}, tenant={}, retryAfter={}s",
                            clientIp, tenantAlias, result.retryAfterSeconds());
                    return writeRateLimitResponse(exchange, result.retryAfterSeconds());
                }

                CachedBodyExchange cachedExchange = new CachedBodyExchange(exchange, bodyBytes);
                return chain.filter(cachedExchange);
            })
            .onErrorResume(e -> {
                log.error("Error in rate limiter filter", e);
                return chain.filter(exchange);
            });
    }

    private Mono<byte[]> readBodyAsBytes(ServerWebExchange exchange) {
        return DataBufferUtils.join(exchange.getRequest().getBody())
            .map(buffer -> {
                byte[] bytes = new byte[buffer.readableByteCount()];
                buffer.read(bytes);
                DataBufferUtils.release(buffer);
                return bytes;
            })
            .defaultIfEmpty(new byte[0]);
    }

    private String extractTenantAlias(byte[] body) {
        if (body.length == 0) return "unknown";
        try {
            Map<String, String> map = objectMapper.readValue(body, Map.class);
            return map.getOrDefault("tenantAlias", "unknown");
        } catch (IOException e) {
            return "unknown";
        }
    }

    private String resolveClientIp(ServerHttpRequest request) {
        String forwarded = request.getHeaders().getFirst(X_FORWARDED_FOR);
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddress() != null && request.getRemoteAddress().getAddress() != null
                ? request.getRemoteAddress().getAddress().getHostAddress()
                : request.getRemoteAddress() != null
                    ? request.getRemoteAddress().getHostString()
                    : "unknown";
    }

    private Mono<Void> writeRateLimitResponse(ServerWebExchange exchange, int retryAfterSeconds) {
        exchange.getResponse().setStatusCode(HttpStatus.TOO_MANY_REQUESTS);
        exchange.getResponse().getHeaders().setContentType(MediaType.APPLICATION_JSON);
        exchange.getResponse().getHeaders().set("Retry-After", String.valueOf(retryAfterSeconds));

        String body = "{\"error\":\"Demasiados intentos. Intente nuevamente en %d segundos\",\"retryAfter\":%d}"
                .formatted(retryAfterSeconds, retryAfterSeconds);

        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        DataBuffer buffer = new DefaultDataBufferFactory().wrap(bytes);
        return exchange.getResponse().writeWith(Mono.just(buffer));
    }

    private static class CachedBodyExchange extends ServerWebExchangeDecorator {
        private final byte[] bodyBytes;

        CachedBodyExchange(ServerWebExchange delegate, byte[] bodyBytes) {
            super(delegate);
            this.bodyBytes = bodyBytes;
            delegate.getAttributes().put("cachedBody", bodyBytes);
        }

        @Override
        public ServerHttpRequest getRequest() {
            return new CachedBodyRequest(super.getDelegate().getRequest(), bodyBytes);
        }
    }

    private static class CachedBodyRequest extends ServerHttpRequestDecorator {
        private final byte[] bodyBytes;

        CachedBodyRequest(ServerHttpRequest delegate, byte[] bodyBytes) {
            super(delegate);
            this.bodyBytes = bodyBytes;
        }

        @Override
        public Flux<DataBuffer> getBody() {
            DataBuffer buffer = new DefaultDataBufferFactory().wrap(bodyBytes);
            return Flux.just(buffer);
        }
    }
}

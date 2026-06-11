package com.tusistema.config;

import org.springframework.core.annotation.Order;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Mono;

import java.nio.charset.StandardCharsets;
import java.util.Base64;

@Component
@Order(-201) // Must run before SecurityWebFilterChainProxy (-100)
public class TenantWebFilter implements WebFilter {

    public static final String X_TENANT_ID = "X-Tenant-ID";

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        String path = exchange.getRequest().getPath().value();
        boolean isSkippedPath = path.startsWith("/actuator/") || path.startsWith("/api/tenants")
                || path.equals("/auth/login") || path.equals("/api/v1/auth/login") || path.startsWith("/admin/")
                || path.startsWith("/logos/") || path.startsWith("/api/v1/admin/")
                || path.startsWith("/api/public/") || path.startsWith("/attachments/")
                || path.equals("/api/v1/users/activate")
                || path.equals("/api/v1/auth/forgot-password")
                || path.equals("/api/v1/auth/reset-password")
                || path.equals("/api/v1/whatsapp/webhook")
                || path.startsWith("/api/v1/surveys/submit")
                || path.equals("/api/v1/platform/config")
                || path.startsWith("/ws/");

        String tenantId = exchange.getRequest().getHeaders().getFirst(X_TENANT_ID);

        if (tenantId == null) {
            tenantId = extractTenantFromJwt(exchange);
        }

        final String resolvedTenantId = tenantId;

        if (resolvedTenantId != null) {
            exchange.getAttributes().put(TenantContext.TENANT_ID_KEY, resolvedTenantId);
            return chain.filter(exchange)
                    .contextWrite(context -> context.put(TenantContext.TENANT_ID_KEY, resolvedTenantId));
        }

        if (isSkippedPath) {
            return chain.filter(exchange);
        }

        return Mono.error(new IllegalArgumentException("Missing X-Tenant-ID header"));
    }

    private String extractTenantFromJwt(ServerWebExchange exchange) {
        String authHeader = exchange.getRequest().getHeaders().getFirst(HttpHeaders.AUTHORIZATION);
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return null;
        }
        try {
            String token = authHeader.substring(7);
            String[] parts = token.split("\\.");
            if (parts.length < 2) return null;
            byte[] decoded = Base64.getUrlDecoder().decode(parts[1]);
            String json = new String(decoded, StandardCharsets.UTF_8);
            int tenantIdx = json.indexOf("\"tenantId\"");
            if (tenantIdx < 0) return null;
            int colonIdx = json.indexOf(':', tenantIdx);
            int start = json.indexOf('"', colonIdx + 1);
            int end = json.indexOf('"', start + 1);
            return json.substring(start + 1, end);
        } catch (Exception e) {
            return null;
        }
    }
}

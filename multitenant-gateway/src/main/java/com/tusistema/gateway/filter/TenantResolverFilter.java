package com.tusistema.gateway.filter;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tusistema.gateway.config.GatewayProperties;
import com.tusistema.gateway.error.ThurniErrorResponse;
import com.tusistema.gateway.model.TenantMapping;
import com.tusistema.gateway.service.AuditService;
import com.tusistema.gateway.service.TenantLookupService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.buffer.DefaultDataBufferFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.List;

@Component
@Order(-100)
public class TenantResolverFilter implements GlobalFilter {

    private static final Logger log = LoggerFactory.getLogger(TenantResolverFilter.class);
    private static final String TENANT_ID_HEADER = "X-Tenant-ID";
    private static final String TENANT_ATTR = "resolvedTenantId";
    private static final String START_TIME_ATTR = "requestStartTime";
    private static final List<String> PUBLIC_PATHS = List.of("/auth/");

    private final TenantLookupService lookupService;
    private final AuditService auditService;
    private final ObjectMapper objectMapper;
    private final GatewayProperties properties;

    public TenantResolverFilter(TenantLookupService lookupService, AuditService auditService,
                                ObjectMapper objectMapper, GatewayProperties properties) {
        this.lookupService = lookupService;
        this.auditService = auditService;
        this.objectMapper = objectMapper;
        this.properties = properties;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        exchange.getAttributes().put(START_TIME_ATTR, System.currentTimeMillis());

        String path = exchange.getRequest().getPath().value();
        for (String prefix : PUBLIC_PATHS) {
            if (path.startsWith(prefix)) {
                return chain.filter(exchange)
                        .then(Mono.fromRunnable(() -> audit(exchange, null)));
            }
        }

        String existingTenantId = exchange.getRequest().getHeaders().getFirst(TENANT_ID_HEADER);
        if (existingTenantId != null) {
            exchange.getAttributes().put(TENANT_ATTR, existingTenantId);
            return chain.filter(exchange)
                    .then(Mono.fromRunnable(() -> audit(exchange, existingTenantId)));
        }

        String jwtTenantId = extractTenantFromJwt(exchange.getRequest());
        if (jwtTenantId != null) {
            ServerHttpRequest mutated = exchange.getRequest().mutate()
                    .header(TENANT_ID_HEADER, jwtTenantId)
                    .build();
            ServerWebExchange mutatedExchange = exchange.mutate()
                    .request(mutated)
                    .build();
            mutatedExchange.getAttributes().put(TENANT_ATTR, jwtTenantId);
            return chain.filter(mutatedExchange)
                    .then(Mono.fromRunnable(() -> audit(mutatedExchange, jwtTenantId)));
        }

        String subdomain = extractSubdomain(exchange.getRequest());
        if (subdomain == null) {
            return chain.filter(exchange)
                    .then(Mono.fromRunnable(() -> audit(exchange, null)));
        }

        return lookupService.resolve(subdomain)
                .flatMap(mapping -> {
                    if (mapping.tenantId() == null) {
                        // No tenant found — pass through (admin.tsxsoftlond.com, etc.)
                        return chain.filter(exchange)
                                .then(Mono.fromRunnable(() -> audit(exchange, null)));
                    }
                    if (!mapping.active()) {
                        return writeErrorResponse(exchange,
                                ThurniErrorResponse.tenantSuspended(),
                                HttpStatus.FORBIDDEN,
                                mapping.tenantId());
                    }

                    ServerHttpRequest mutated = exchange.getRequest().mutate()
                            .header(TENANT_ID_HEADER, mapping.tenantId())
                            .build();
                    ServerWebExchange mutatedExchange = exchange.mutate()
                            .request(mutated)
                            .build();
                    mutatedExchange.getAttributes().put(TENANT_ATTR, mapping.tenantId());

                    return chain.filter(mutatedExchange)
                            .then(Mono.fromRunnable(() -> audit(mutatedExchange, mapping.tenantId())));
                });
    }

    private String extractSubdomain(ServerHttpRequest request) {
        String host = request.getHeaders().getFirst("X-Forwarded-Host");
        if (host == null || !containsSuffix(host)) {
            host = request.getHeaders().getFirst("Host");
        }
        for (String suffix : properties.getDomainSuffixes()) {
            if (host != null && host.contains(suffix)) {
                return host.substring(0, host.indexOf('.'));
            }
        }
        String origin = request.getHeaders().getFirst("Origin");
        for (String suffix : properties.getDomainSuffixes()) {
            if (origin != null && origin.contains(suffix)) {
                String withoutProtocol = origin.replaceFirst("https?://", "");
                if (withoutProtocol.contains(suffix)) {
                    return withoutProtocol.substring(0, withoutProtocol.indexOf('.'));
                }
            }
        }
        return null;
    }

    private String extractTenantFromJwt(ServerHttpRequest request) {
        String authHeader = request.getHeaders().getFirst("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return null;
        }
        try {
            String token = authHeader.substring(7);
            String payload = new String(Base64.getUrlDecoder().decode(token.split("\\.")[1]), StandardCharsets.UTF_8);
            JsonNode root = objectMapper.readTree(payload);
            JsonNode tenantId = root.get("tenantId");
            return tenantId != null ? tenantId.asText() : null;
        } catch (Exception e) {
            log.debug("Failed to extract tenantId from JWT: {}", e.getMessage());
            return null;
        }
    }

    private boolean containsSuffix(String host) {
        if (host == null) return false;
        for (String suffix : properties.getDomainSuffixes()) {
            if (host.contains(suffix)) return true;
        }
        return false;
    }

    private Mono<Void> writeErrorResponse(ServerWebExchange exchange, ThurniErrorResponse body,
                                           HttpStatus status, String tenantId) {
        exchange.getResponse().setStatusCode(status);
        exchange.getResponse().getHeaders().setContentType(MediaType.APPLICATION_JSON);
        if (tenantId != null) {
            exchange.getAttributes().put(TENANT_ATTR, tenantId);
        }

        byte[] bytes;
        try {
            bytes = objectMapper.writeValueAsBytes(body);
        } catch (JsonProcessingException e) {
            bytes = "{\"error\":true,\"message\":\"Unexpected error\"}".getBytes(StandardCharsets.UTF_8);
        }

        return exchange.getResponse()
                .writeWith(Mono.just(new DefaultDataBufferFactory().wrap(bytes)))
                .then(Mono.fromRunnable(() -> audit(exchange, tenantId)));
    }

    private void audit(ServerWebExchange exchange, String tenantId) {
        Long start = exchange.getAttribute(START_TIME_ATTR);
        long elapsed = start != null ? System.currentTimeMillis() - start : 0;

        auditService.log(
                exchange.getRequest().getRemoteAddress() != null
                        && exchange.getRequest().getRemoteAddress().getAddress() != null
                        ? exchange.getRequest().getRemoteAddress().getAddress().getHostAddress()
                        : "unknown",
                tenantId,
                exchange.getRequest().getMethod().toString(),
                exchange.getRequest().getPath().value(),
                exchange.getResponse().getStatusCode() != null
                        ? exchange.getResponse().getStatusCode().value()
                        : 0,
                elapsed
        );
    }
}

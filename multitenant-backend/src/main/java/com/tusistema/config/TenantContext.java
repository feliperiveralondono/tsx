package com.tusistema.config;

import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;
import reactor.util.context.ContextView;

public class TenantContext {

    public static final String TENANT_ID_KEY = "tenantId";

    private TenantContext() {
    }

    @SuppressWarnings("unchecked")
    public static Mono<String> getTenantId() {
        return Mono.deferContextual(ctx -> {
            java.util.Optional<String> direct = ctx.getOrEmpty(TENANT_ID_KEY);
            if (direct.isPresent()) {
                return Mono.just(direct.get());
            }
            java.util.Optional<ServerWebExchange> exchange = ctx.getOrEmpty(ServerWebExchange.class);
            if (exchange.isPresent()) {
                Object attr = exchange.get().getAttribute(TENANT_ID_KEY);
                if (attr instanceof String s) {
                    return Mono.just(s);
                }
            }
            return Mono.empty();
        });
    }
}

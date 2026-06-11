package com.tusistema.project.infrastructure.security;

import com.tusistema.config.TenantContext;
import com.tusistema.project.domain.exception.TenantContextMissingException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Mono;

@Component
public class ReactiveTenantContextHolder {

    public Mono<String> getTenantId() {
        return TenantContext.getTenantId()
            .switchIfEmpty(fromSecurityContext());
    }

    private Mono<String> fromSecurityContext() {
        return ReactiveSecurityContextHolder.getContext()
            .map(ctx -> ctx.getAuthentication())
            .flatMap(auth -> {
                if (auth != null && auth.getDetails() instanceof String tid && !tid.isBlank()) {
                    return Mono.just(tid);
                }
                return Mono.empty();
            })
            .switchIfEmpty(Mono.error(new TenantContextMissingException()));
    }

    public Mono<String> getCurrentUserId() {
        return ReactiveSecurityContextHolder.getContext()
            .doOnNext(ctx -> {
                Authentication auth = ctx.getAuthentication();
                System.err.println("[getCurrentUserId] SecurityContext auth=" + auth + ", principal=" + (auth != null ? auth.getPrincipal() : "null") + ", type=" + (auth != null && auth.getPrincipal() != null ? auth.getPrincipal().getClass().getName() : "N/A"));
            })
            .map(ctx -> ctx.getAuthentication())
            .flatMap(auth -> {
                if (auth != null && auth.getPrincipal() instanceof String principal && !principal.isBlank()) {
                    System.err.println("[getCurrentUserId] found userId: " + principal);
                    return Mono.just(principal);
                }
                System.err.println("[getCurrentUserId] principal not a String or null: " + (auth != null ? auth.getPrincipal() : "null"));
                return Mono.empty();
            })
            .switchIfEmpty(Mono.defer(() -> {
                System.err.println("[getCurrentUserId] No security context or empty, throwing TenantContextMissingException");
                return Mono.error(new TenantContextMissingException());
            }));
    }

    public Mono<TenantUserContext> getTenantUserContext() {
        return Mono.zip(getTenantId(), getCurrentUserId(), TenantUserContext::new);
    }

    public record TenantUserContext(String tenantId, String userId) {}
}

package com.tusistema.analytics;

import com.tusistema.config.TenantContext;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/v1/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping
    public Mono<AnalyticsDTO> getAnalytics(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(required = false) String priority,
            @RequestParam(required = false) String assignedTo) {
        return ReactiveSecurityContextHolder.getContext()
                .flatMap(ctx -> {
                    Authentication auth = ctx.getAuthentication();
                    String username = auth.getName();
                    boolean isAdmin = auth.getAuthorities().stream()
                            .anyMatch(a -> a.getAuthority().contains("ADMIN") || a.getAuthority().contains("SUPERVISOR"));
                    return TenantContext.getTenantId()
                            .flatMap(tenantId -> analyticsService.compute(tenantId, username, isAdmin, startDate, endDate, priority, assignedTo));
                });
    }

    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<KPIEvent> streamAnalytics() {
        return analyticsService.stream();
    }
}

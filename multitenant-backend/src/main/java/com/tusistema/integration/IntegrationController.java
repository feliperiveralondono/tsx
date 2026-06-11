package com.tusistema.integration;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/integration")
public class IntegrationController {

    private static final Logger log = LoggerFactory.getLogger(IntegrationController.class);

    private final TicketIntegrationHandler handler;

    public IntegrationController(TicketIntegrationHandler handler) {
        this.handler = handler;
    }

    @PostMapping("/validate/{ticketId}")
    public Mono<ResponseEntity<Map<String, Object>>> validateTicket(
            @RequestHeader("X-Tenant-ID") String tenantId,
            @PathVariable long ticketId) {
        return handler.processSingleTicket(tenantId, ticketId)
                .then(Mono.just(ResponseEntity.ok(Map.<String, Object>of(
                        "status", "processed",
                        "ticketId", ticketId
                ))))
                .onErrorResume(e -> {
                    log.error("Failed to validate ticket #{}: {}", ticketId, e.getMessage());
                    return Mono.just(ResponseEntity.<Map<String, Object>>internalServerError().body(
                            Map.of("status", "error", "message", (Object) e.getMessage())));
                });
    }

    @PostMapping("/process-pending")
    public Mono<ResponseEntity<Map<String, Object>>> processPending(
            @RequestHeader("X-Tenant-ID") String tenantId) {
        return handler.processPendingVacacionesTickets(tenantId)
                .then(Mono.just(ResponseEntity.ok(Map.<String, Object>of(
                        "status", "processing",
                        "tenantId", tenantId
                ))))
                .onErrorResume(e -> {
                    log.error("Failed to process pending tickets: {}", e.getMessage());
                    return Mono.just(ResponseEntity.<Map<String, Object>>internalServerError().body(
                            Map.of("status", "error", "message", (Object) e.getMessage())));
                });
    }
}

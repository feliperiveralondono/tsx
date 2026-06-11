package com.tusistema.whatsapp;

import com.tusistema.whatsapp.model.WhatsAppWebhookPayload;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/v1/whatsapp/webhook")
public class WhatsAppWebhookHandler {

    private static final Logger log = LoggerFactory.getLogger(WhatsAppWebhookHandler.class);

    private final WhatsAppService whatsAppService;
    private final String verifyToken;

    public WhatsAppWebhookHandler(WhatsAppService whatsAppService,
                                   @Value("${whatsapp.webhook.verify-token}") String verifyToken) {
        this.whatsAppService = whatsAppService;
        this.verifyToken = verifyToken;
    }

    @GetMapping(produces = MediaType.TEXT_PLAIN_VALUE)
    public Mono<String> verifyWebhook(
            @RequestParam("hub.mode") String mode,
            @RequestParam("hub.verify_token") String token,
            @RequestParam("hub.challenge") String challenge) {

        if ("subscribe".equals(mode) && verifyToken.equals(token)) {
            log.info("Webhook verified successfully");
            return Mono.just(challenge);
        }
        log.warn("Webhook verification failed: mode={}, token={}", mode, token);
        return Mono.error(new RuntimeException("Verification failed"));
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public Mono<ResponseEntity<Void>> handleWebhook(
            @RequestHeader("X-Tenant-ID") String tenantId,
            @RequestBody Mono<WhatsAppWebhookPayload> payloadMono) {

        log.info("Received WhatsApp webhook for tenant: {}", tenantId);
        String schema = "tenant_" + tenantId;

        return payloadMono
                .doOnNext(payload -> whatsAppService.processIncoming(tenantId, schema, payload)
                        .subscribe(
                                null,
                                err -> log.error("Async webhook processing failed for tenant {}: {}", tenantId, err.getMessage())
                        ))
                .thenReturn(ResponseEntity.ok().<Void>build());
    }
}

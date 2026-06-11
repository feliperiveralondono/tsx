package com.tusistema.email;

import com.tusistema.ticket.application.EmailTicketHandler;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/email/inbound")
public class InboundEmailController {

    private static final Logger log = LoggerFactory.getLogger(InboundEmailController.class);
    private final EmailTicketHandler emailTicketHandler;

    public InboundEmailController(EmailTicketHandler emailTicketHandler) {
        this.emailTicketHandler = emailTicketHandler;
    }

    @PostMapping
    public Mono<ResponseEntity<String>> receive(
            @RequestHeader("X-Tenant-ID") String tenantId,
            @RequestBody Map<String, String> payload) {

        String fromName = payload.getOrDefault("from_name", "Desconocido");
        String fromEmail = payload.getOrDefault("from", payload.getOrDefault("sender", "unknown@unknown.com"));
        String subject = payload.getOrDefault("subject", "Sin asunto");
        String body = payload.getOrDefault("body", payload.getOrDefault("text", ""));

        log.info("Inbound email from {} <{}> subject='{}' for tenant {}", fromName, fromEmail, subject, tenantId);

        return emailTicketHandler.createFromEmail(tenantId, fromName, fromEmail, subject, body)
                .thenReturn(ResponseEntity.ok("Ticket created"))
                .onErrorResume(e -> {
                    log.error("Failed to create ticket from email: {}", e.getMessage());
                    return Mono.just(ResponseEntity.internalServerError().body("Failed: " + e.getMessage()));
                });
    }

    @PostMapping("/sendgrid")
    public Mono<ResponseEntity<String>> receiveSendgrid(
            @RequestHeader("X-Tenant-ID") String tenantId,
            @RequestBody String rawBody) {

        log.info("SendGrid inbound email received for tenant {}", tenantId);
        return Mono.just(ResponseEntity.ok("Received"));
    }

    @PostMapping("/mailgun")
    public Mono<ResponseEntity<String>> receiveMailgun(
            @RequestHeader("X-Tenant-ID") String tenantId,
            @RequestParam Map<String, String> params) {

        String from = params.getOrDefault("from", "unknown@unknown.com");
        String subject = params.getOrDefault("subject", "Sin asunto");
        String body = params.getOrDefault("stripped-text", params.getOrDefault("body-plain", ""));

        log.info("Mailgun inbound email from '{}' subject='{}' for tenant {}", from, subject, tenantId);

        String fromName = from;
        String fromEmail = from;
        if (from.contains("<") && from.contains(">")) {
            fromName = from.substring(0, from.indexOf('<')).trim();
            fromEmail = from.substring(from.indexOf('<') + 1, from.indexOf('>'));
        }

        return emailTicketHandler.createFromEmail(tenantId, fromName, fromEmail, subject, body)
                .thenReturn(ResponseEntity.ok("Ticket created"))
                .onErrorResume(e -> {
                    log.error("Failed to create ticket from Mailgun email: {}", e.getMessage());
                    return Mono.just(ResponseEntity.ok("Received (error: " + e.getMessage() + ")"));
                });
    }
}

package com.tusistema.escalation;

import com.tusistema.config.TenantContext;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.List;

@RestController
@RequestMapping("/api/v1/escalations")
public class EscalationController {

    private final EscalationService escalationService;
    private final EscalationAuditRepository auditRepository;

    public EscalationController(EscalationService escalationService,
                                 EscalationAuditRepository auditRepository) {
        this.escalationService = escalationService;
        this.auditRepository = auditRepository;
    }

    @GetMapping("/rules")
    public Mono<List<EscalationRule>> getRules() {
        return TenantContext.getTenantId()
                .defaultIfEmpty("tenant_demo")
                .map(tenantId -> escalationService.getDefaultRules(tenantId));
    }

    @GetMapping("/audit")
    public Flux<EscalationAuditLog> getAuditLogs() {
        return TenantContext.getTenantId()
                .defaultIfEmpty("tenant_demo")
                .flatMapMany(tenantId ->
                        auditRepository.findAll()
                                .filter(log -> log.tenantId().equals(tenantId)));
    }
}

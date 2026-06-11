package com.tusistema.escalation;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class EscalationTask {

    private static final Logger log = LoggerFactory.getLogger(EscalationTask.class);

    private final EscalationService escalationService;

    public EscalationTask(EscalationService escalationService) {
        this.escalationService = escalationService;
    }

    @Scheduled(fixedRate = 60_000)
    public void evaluate() {
        log.debug("Running escalation evaluation...");
        escalationService.evaluateAllTenants()
                .doOnSuccess(v -> log.debug("Escalation evaluation completed"))
                .doOnError(e -> log.error("Escalation evaluation failed", e))
                .subscribe();
    }
}

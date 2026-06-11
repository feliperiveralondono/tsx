package com.tusistema.integration;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class VacacionesPollingTask {

    private static final Logger log = LoggerFactory.getLogger(VacacionesPollingTask.class);

    private final TicketIntegrationHandler handler;

    public VacacionesPollingTask(TicketIntegrationHandler handler) {
        this.handler = handler;
    }

    @Scheduled(fixedDelay = 300_000)
    public void pollPendingVacaciones() {
        log.debug("Polling for pending VACACIONES tickets...");
        handler.processPendingVacacionesTickets("demo")
                .subscribe(
                        null,
                        e -> log.error("Vacaciones polling failed: {}", e.getMessage())
                );
    }
}

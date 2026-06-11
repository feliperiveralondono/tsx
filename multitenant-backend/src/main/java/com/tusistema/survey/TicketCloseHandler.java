package com.tusistema.survey;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Mono;

@Component
public class TicketCloseHandler {

    private static final Logger log = LoggerFactory.getLogger(TicketCloseHandler.class);

    private final SurveyService surveyService;

    public TicketCloseHandler(SurveyService surveyService) {
        this.surveyService = surveyService;
    }

    public Mono<Void> onTicketClosed(String tenantId, long ticketId, String ticketTitle,
                                      String customerPhone, String customerName, String schema) {
        log.info("Ticket #{} closed for tenant {}. Sending survey to {}...",
                ticketId, tenantId, customerPhone);

        return surveyService.sendSurveyLink(tenantId, ticketId, ticketTitle,
                customerPhone, customerName, schema);
    }
}

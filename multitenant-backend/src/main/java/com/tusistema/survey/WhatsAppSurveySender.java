package com.tusistema.survey;

import com.tusistema.whatsapp.WhatsAppApiClient;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.Map;

@Service
public class WhatsAppSurveySender {

    private static final Logger log = LoggerFactory.getLogger(WhatsAppSurveySender.class);
    private final WhatsAppApiClient whatsAppApiClient;

    public WhatsAppSurveySender(WhatsAppApiClient whatsAppApiClient) {
        this.whatsAppApiClient = whatsAppApiClient;
    }

    public Mono<Void> sendSurveyLink(String tenantId, String customerPhone,
                                      String customerName, String ticketTitle,
                                      String surveyUrl) {
        String fullUrl = "https://tsx.app" + surveyUrl;

        List<Map<String, Object>> parameters = List.of(
                Map.of("type", "text", "text", customerName),
                Map.of("type", "text", "text", ticketTitle),
                Map.of("type", "text", "text", fullUrl)
        );

        return whatsAppApiClient.sendTemplateMessage(tenantId, customerPhone,
                        "survey_invitation", "es_MX", parameters)
                .doOnSuccess(v -> log.info("Survey invitation sent to {} ({}) for tenant {}",
                        customerName, customerPhone, tenantId))
                .onErrorResume(e -> {
                    log.error("Failed to send survey via WhatsApp to {}: {}",
                            customerPhone, e.getMessage());
                    log.info("Falling back to log-only mode for survey to {} ({})", customerName, customerPhone);
                    log.info("Survey URL: {}", fullUrl);
                    return Mono.empty();
                });
    }
}

package com.tusistema.survey;

import com.tusistema.survey.SurveyTokenService.SurveyToken;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.time.Instant;

@Service
public class SurveyService {

    private static final Logger log = LoggerFactory.getLogger(SurveyService.class);

    private final SurveyTokenService tokenService;
    private final SatisfactionSurveyRepository surveyRepository;
    private final QualityFollowUpService followUpService;
    private final WhatsAppSurveySender whatsAppSender;

    public SurveyService(SurveyTokenService tokenService,
                          SatisfactionSurveyRepository surveyRepository,
                          QualityFollowUpService followUpService,
                          WhatsAppSurveySender whatsAppSender) {
        this.tokenService = tokenService;
        this.surveyRepository = surveyRepository;
        this.followUpService = followUpService;
        this.whatsAppSender = whatsAppSender;
    }

    public String generateSurveyLink(String tenantId, long ticketId, String ticketTitle) {
        String token = tokenService.generateToken(tenantId, ticketId);
        log.info("Survey link generated for ticket #{} (tenant: {}): token={}", ticketId, tenantId, token);
        return token;
    }

    public Mono<Void> sendSurveyLink(String tenantId, long ticketId, String ticketTitle,
                                      String customerPhone, String customerName, String schema) {
        String token = generateSurveyLink(tenantId, ticketId, ticketTitle);
        String surveyUrl = "/survey?token=" + token;

        return whatsAppSender.sendSurveyLink(tenantId, customerPhone, customerName, ticketTitle, surveyUrl)
                .doOnSuccess(v -> log.info("Survey link sent for ticket #{} to {} (tenant: {})",
                        ticketId, customerPhone, tenantId))
                .doOnError(e -> log.error("Failed to send survey link for ticket #{}: {}",
                        ticketId, e.getMessage()));
    }

    public Mono<SatisfactionSurvey> submitSurvey(String token, int score, String feedback) {
        if (score < 1 || score > 5) {
            return Mono.error(new IllegalArgumentException("Score must be between 1 and 5"));
        }

        return tokenService.validateToken(token)
                .flatMap(surveyToken ->
                        surveyRepository.existsByTicketId(surveyToken.ticketId())
                                .flatMap(exists -> {
                                    if (exists) {
                                        return Mono.error(new RuntimeException(
                                                "Survey already submitted for ticket #" + surveyToken.ticketId()));
                                    }

                                    SatisfactionSurvey survey = new SatisfactionSurvey(
                                            null, surveyToken.tenantId(), surveyToken.ticketId(),
                                            null, null, null,
                                            score, feedback, surveyToken.tokenId(),
                                            false, Instant.now(), Instant.now()
                                                    .plusSeconds(604800)
                                    );

                                    return surveyRepository.save(survey)
                                            .flatMap(saved -> {
                                                if (score <= 2) {
                                                    String schema = "tenant_" + surveyToken.tenantId();
                                                    return followUpService
                                                            .createFollowUp(surveyToken.tenantId(),
                                                                    surveyToken.ticketId(), schema, score, feedback)
                                                            .then(Mono.defer(() -> {
                                                                SatisfactionSurvey updated = new SatisfactionSurvey(
                                                                        saved.id(), saved.tenantId(), saved.ticketId(),
                                                                        saved.ticketTitle(), saved.customerPhone(),
                                                                        saved.customerName(), saved.score(),
                                                                        saved.feedback(), saved.tokenId(),
                                                                        true, saved.submittedAt(), saved.tokenExpiresAt()
                                                                );
                                                                return surveyRepository.save(updated);
                                                            }));
                                                }
                                                return Mono.just(saved);
                                            });
                                })
                );
    }

    public Mono<SurveyToken> validateSurveyToken(String token) {
        return tokenService.validateToken(token);
    }
}

package com.tusistema.survey;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/surveys")
public class SurveyController {

    private static final Logger log = LoggerFactory.getLogger(SurveyController.class);

    private final SurveyService surveyService;

    public SurveyController(SurveyService surveyService) {
        this.surveyService = surveyService;
    }

    @PostMapping(value = "/submit", consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<SatisfactionSurvey> submitSurvey(@RequestBody SurveySubmitRequest request) {
        if (request.token() == null || request.token().isBlank()) {
            return Mono.error(new IllegalArgumentException("Token is required"));
        }
        if (request.score() < 1 || request.score() > 5) {
            return Mono.error(new IllegalArgumentException("Score must be between 1 and 5"));
        }

        log.info("Survey submission: token={}, score={}", maskToken(request.token()), request.score());
        return surveyService.submitSurvey(request.token(), request.score(), request.feedback());
    }

    @PostMapping("/validate-token")
    public Mono<Map<String, Object>> validateToken(@RequestBody Map<String, String> body) {
        String token = body.get("token");
        if (token == null || token.isBlank()) {
            return Mono.error(new IllegalArgumentException("Token is required"));
        }
        return surveyService.validateSurveyToken(token)
                .map(st -> Map.<String, Object>of(
                        "valid", true,
                        "tenantId", st.tenantId(),
                        "ticketId", st.ticketId()
                ));
    }

    private String maskToken(String token) {
        if (token == null || token.length() < 10) return token;
        return token.substring(0, 6) + "..." + token.substring(token.length() - 4);
    }

    public record SurveySubmitRequest(String token, int score, String feedback) {}
}

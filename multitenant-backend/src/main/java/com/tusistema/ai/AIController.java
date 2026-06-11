package com.tusistema.ai;

import com.tusistema.config.TenantContext;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/ai")
public class AIController {

    private static final Logger log = LoggerFactory.getLogger(AIController.class);

    private final AIService aiService;

    public AIController(AIService aiService) {
        this.aiService = aiService;
    }

    @PostMapping(value = "/summarize", produces = MediaType.APPLICATION_JSON_VALUE)
    public Mono<Map<String, Object>> summarizeChat(@RequestParam String chatId) {
        return TenantContext.getTenantId()
                .switchIfEmpty(Mono.error(new SecurityException("Tenant ID required")))
                .flatMap(tenantId -> {
                    String schema = "tenant_" + tenantId;
                    log.info("AI summary requested: chatId={}, tenant: {}", chatId, tenantId);

                    return aiService.generateSummary(tenantId, chatId, schema)
                            .map(summary -> Map.<String, Object>of(
                                    "chatId", chatId,
                                    "summary", summary,
                                    "isAiGenerated", true
                            ));
                });
    }
}

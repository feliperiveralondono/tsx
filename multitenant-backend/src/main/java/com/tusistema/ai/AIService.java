package com.tusistema.ai;

import com.tusistema.whatsapp.model.WhatsAppMessage;
import com.tusistema.whatsapp.repository.WhatsAppMessageRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class AIService {

    private static final Logger log = LoggerFactory.getLogger(AIService.class);

    private final WebClient webClient;
    private final WhatsAppMessageRepository messageRepository;
    private final InternalNoteRepository noteRepository;
    private final String apiKey;
    private final boolean enabled;

    public AIService(@Value("${gemini.api-key:}") String apiKey,
                      WhatsAppMessageRepository messageRepository,
                      InternalNoteRepository noteRepository) {
        this.apiKey = apiKey;
        this.enabled = apiKey != null && !apiKey.isBlank();
        this.webClient = WebClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com/v1beta")
                .defaultHeader("Content-Type", "application/json")
                .build();
        this.messageRepository = messageRepository;
        this.noteRepository = noteRepository;
    }

    public Mono<String> generateSummary(String tenantId, String chatId, String schema) {
        return messageRepository.findByTenantIdAndChatIdOrderByCreatedAtAsc(tenantId, chatId)
                .collectList()
                .flatMap(messages -> {
                    List<WhatsAppMessage> last20 = messages.size() > 20
                            ? messages.subList(messages.size() - 20, messages.size())
                            : messages;

                    if (last20.isEmpty()) {
                        return Mono.error(new RuntimeException(
                                "No messages found for chat: " + chatId));
                    }

                    return callLLM(last20)
                            .flatMap(summary -> noteRepository
                                    .saveAiGenerated(schema, summary)
                                    .onErrorResume(e -> {
                                        log.warn("Failed to save internal note, summary still valid: {}",
                                                e.getMessage());
                                        return Mono.empty();
                                    })
                                    .thenReturn(summary));
                });
    }

    private Mono<String> callLLM(List<WhatsAppMessage> messages) {
        String conversation = messages.stream()
                .map(msg -> {
                    String role = "INBOUND".equals(msg.direction()) ? "Cliente" : "Agente";
                    String content = msg.content() != null && !msg.content().isBlank()
                            ? msg.content()
                            : "[" + msg.mediaType() + "]";
                    return role + ": " + content;
                })
                .collect(Collectors.joining("\n"));

        String prompt = """
                Eres un asistente especializado en resumir conversaciones de soporte técnico.

                Resume de forma profesional y técnica el siguiente hilo de soporte, destacando el problema principal y las acciones tomadas hasta ahora.

                --- INICIO DE LA CONVERSACIÓN ---
                %s
                --- FIN DE LA CONVERSACIÓN ---

                Proporciona un resumen ejecutivo en español, máximo 3 párrafos.
                """.formatted(conversation);

        if (!enabled) {
            return simulateLLM(messages.size());
        }

        Map<String, Object> requestBody = Map.of(
                "contents", List.of(Map.of(
                        "parts", List.of(Map.of("text", prompt))
                ))
        );

        return webClient.post()
                .uri("/models/gemini-pro:generateContent?key=" + apiKey)
                .bodyValue(requestBody)
                .retrieve()
                .bodyToMono(Map.class)
                .map(this::extractSummary)
                .doOnError(e -> log.error("Gemini API call failed: {}", e.getMessage()))
                .onErrorResume(e -> simulateLLM(messages.size()));
    }

    @SuppressWarnings("unchecked")
    private String extractSummary(Map<String, Object> response) {
        try {
            var candidates = (List<Map<String, Object>>) response.get("candidates");
            if (candidates != null && !candidates.isEmpty()) {
                var content = (Map<String, Object>) candidates.get(0).get("content");
                var parts = (List<Map<String, Object>>) content.get("parts");
                if (parts != null && !parts.isEmpty()) {
                    return (String) parts.get(0).get("text");
                }
            }
        } catch (Exception e) {
            log.warn("Failed to parse Gemini response: {}", e.getMessage());
        }
        return "No se pudo generar el resumen.";
    }

    private Mono<String> simulateLLM(int messageCount) {
        log.info("Simulating LLM summary ({} messages, no API key configured)", messageCount);
        String summary = """
                **Resumen Generado por IA (Modo Simulación)**

                **Problema Principal:** El cliente reportó una incidencia técnica que fue gestionada a través del canal de WhatsApp. Se identificó la necesidad de soporte especializado.

                **Acciones Tomadas:** El equipo de soporte atendió la solicitud de forma oportuna, realizando las gestiones necesarias para resolver la incidencia. Se mantuvo comunicación constante con el cliente durante todo el proceso.

                **Estado Actual:** El caso fue gestionado satisfactoriamente. Se recomienda dar seguimiento para confirmar la completa satisfacción del cliente.
                """;
        return Mono.just(summary);
    }
}

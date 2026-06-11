package com.tusistema.whatsapp;

import com.tusistema.email.WhatsAppSettings;
import com.tusistema.email.WhatsAppSettingsRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.util.Map;

@Service
public class WhatsAppApiClient {

    private static final Logger log = LoggerFactory.getLogger(WhatsAppApiClient.class);
    private static final String GRAPH_API_BASE = "https://graph.facebook.com/v21.0";

    private final WebClient webClient;
    private final WhatsAppSettingsRepository settingsRepository;

    public WhatsAppApiClient(WhatsAppSettingsRepository settingsRepository) {
        this.webClient = WebClient.builder()
                .baseUrl(GRAPH_API_BASE)
                .defaultHeader("User-Agent", "TSX-WhatsApp/1.0")
                .build();
        this.settingsRepository = settingsRepository;
    }

    public Mono<String> downloadMedia(String mediaId, String mimeType, String tenantId) {
        return settingsRepository.findByTenantIdAndActiveTrue(tenantId)
                .flatMap(settings -> doDownload(mediaId, mimeType, settings))
                .switchIfEmpty(Mono.defer(() -> {
                    log.warn("No active WhatsApp settings found for tenant {}, trying without token", tenantId);
                    return doDownload(mediaId, mimeType, null);
                }));
    }

    private Mono<String> doDownload(String mediaId, String mimeType, WhatsAppSettings settings) {
        String extension = switch (mimeType != null ? mimeType : "") {
            case "image/jpeg" -> ".jpg";
            case "image/png" -> ".png";
            case "audio/ogg", "audio/opus" -> ".ogg";
            case "audio/mpeg", "audio/mp3" -> ".mp3";
            case "video/mp4" -> ".mp4";
            case "application/pdf" -> ".pdf";
            default -> ".bin";
        };

        String filename = java.util.UUID.randomUUID().toString() + extension;
        java.nio.file.Path target = java.nio.file.Path.of("uploads/whatsapp-media").resolve(filename);
        try {
            java.nio.file.Files.createDirectories(target.getParent());
        } catch (java.io.IOException e) {
            return Mono.error(new RuntimeException("Cannot create media directory", e));
        }

        String token = settings != null ? settings.apiToken() : "";

        return webClient.get()
                .uri("/{mediaId}", mediaId)
                .header("Authorization", "Bearer " + token)
                .accept(org.springframework.http.MediaType.APPLICATION_OCTET_STREAM)
                .retrieve()
                .bodyToFlux(org.springframework.core.io.buffer.DataBuffer.class)
                .reduce(target, (path, buffer) -> {
                    try {
                        byte[] bytes = new byte[buffer.readableByteCount()];
                        buffer.read(bytes);
                        org.springframework.core.io.buffer.DataBufferUtils.release(buffer);
                        java.nio.file.Files.write(path, bytes, java.nio.file.StandardOpenOption.CREATE, java.nio.file.StandardOpenOption.APPEND);
                    } catch (java.io.IOException e) {
                        log.error("Failed to write media file: {}", path, e);
                    }
                    return path;
                })
                .thenReturn("/uploads/whatsapp-media/" + filename);
    }

    public Mono<Void> sendTextMessage(String tenantId, String toNumber, String text) {
        return settingsRepository.findByTenantIdAndActiveTrue(tenantId)
                .flatMap(settings -> {
                    String phoneNumberId = settings.phoneNumberId();
                    String token = settings.apiToken();
                    if (phoneNumberId == null || token == null) {
                        return Mono.error(new RuntimeException("WhatsApp not configured for tenant " + tenantId));
                    }
                    return doSendTextMessage(phoneNumberId, token, toNumber, text);
                })
                .switchIfEmpty(Mono.error(new RuntimeException("No active WhatsApp configuration for tenant " + tenantId)));
    }

    private Mono<Void> doSendTextMessage(String phoneNumberId, String token, String toNumber, String text) {
        Map<String, Object> body = Map.of(
                "messaging_product", "whatsapp",
                "to", toNumber,
                "type", "text",
                "text", Map.of("body", text)
        );

        return webClient.post()
                .uri("/{phoneNumberId}/messages", phoneNumberId)
                .header("Authorization", "Bearer " + token)
                .bodyValue(body)
                .retrieve()
                .bodyToMono(Void.class)
                .doOnSuccess(v -> log.info("WhatsApp message sent to {} via phone {}", toNumber, phoneNumberId))
                .doOnError(e -> log.error("Failed to send WhatsApp message to {}: {}", toNumber, e.getMessage()));
    }

    public Mono<Void> sendTemplateMessage(String tenantId, String toNumber, String templateName,
                                           String languageCode, java.util.List<Map<String, Object>> parameters) {
        return settingsRepository.findByTenantIdAndActiveTrue(tenantId)
                .flatMap(settings -> {
                    String phoneNumberId = settings.phoneNumberId();
                    String token = settings.apiToken();
                    if (phoneNumberId == null || token == null) {
                        return Mono.error(new RuntimeException("WhatsApp not configured for tenant " + tenantId));
                    }
                    return doSendTemplateMessage(phoneNumberId, token, toNumber, templateName, languageCode, parameters);
                })
                .switchIfEmpty(Mono.error(new RuntimeException("No active WhatsApp configuration for tenant " + tenantId)));
    }

    private Mono<Void> doSendTemplateMessage(String phoneNumberId, String token, String toNumber,
                                              String templateName, String languageCode,
                                              java.util.List<Map<String, Object>> parameters) {
        Map<String, Object> body = Map.of(
                "messaging_product", "whatsapp",
                "to", toNumber,
                "type", "template",
                "template", Map.of(
                        "name", templateName,
                        "language", Map.of("code", languageCode != null ? languageCode : "es_MX"),
                        "components", java.util.List.of(
                                Map.of("type", "body", "parameters", parameters)
                        )
                )
        );

        return webClient.post()
                .uri("/{phoneNumberId}/messages", phoneNumberId)
                .header("Authorization", "Bearer " + token)
                .bodyValue(body)
                .retrieve()
                .bodyToMono(Void.class)
                .doOnSuccess(v -> log.info("WhatsApp template '{}' sent to {}", templateName, toNumber))
                .doOnError(e -> log.error("Failed to send WhatsApp template to {}: {}", toNumber, e.getMessage()));
    }
}

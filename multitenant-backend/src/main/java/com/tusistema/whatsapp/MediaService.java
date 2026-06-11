package com.tusistema.whatsapp;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.core.io.buffer.DataBufferUtils;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.UUID;

@Service
public class MediaService {

    private static final Logger log = LoggerFactory.getLogger(MediaService.class);

    private final WebClient webClient;
    private final Path downloadDir;

    public MediaService(@Value("${whatsapp.media.download-directory:uploads/whatsapp-media}") String dir) {
        this.webClient = WebClient.builder()
                .baseUrl("https://graph.facebook.com/v21.0")
                .defaultHeader("User-Agent", "TSX-WhatsApp/1.0")
                .build();
        this.downloadDir = Path.of(dir);
        try {
            Files.createDirectories(this.downloadDir);
        } catch (IOException e) {
            throw new IllegalStateException("Cannot create media directory: " + dir, e);
        }
    }

    public Mono<String> downloadMedia(String mediaId, String mimeType, String accessToken) {
        String extension = switch (mimeType != null ? mimeType : "") {
            case "image/jpeg" -> ".jpg";
            case "image/png" -> ".png";
            case "audio/ogg", "audio/opus" -> ".ogg";
            case "audio/mpeg", "audio/mp3" -> ".mp3";
            case "video/mp4" -> ".mp4";
            case "application/pdf" -> ".pdf";
            default -> ".bin";
        };

        String filename = UUID.randomUUID().toString() + extension;
        Path target = downloadDir.resolve(filename);

        return webClient.get()
                .uri("/{mediaId}", mediaId)
                .header("Authorization", "Bearer " + accessToken)
                .accept(MediaType.APPLICATION_OCTET_STREAM)
                .retrieve()
                .bodyToFlux(DataBuffer.class)
                .reduce(Path.of(""), (ignore, buffer) -> {
                    try {
                        byte[] bytes = new byte[buffer.readableByteCount()];
                        buffer.read(bytes);
                        DataBufferUtils.release(buffer);
                        Files.write(target, bytes, StandardOpenOption.CREATE, StandardOpenOption.APPEND);
                    } catch (IOException e) {
                        log.error("Failed to write media file: {}", target, e);
                    }
                    return target;
                })
                .thenReturn("/" + downloadDir.getFileName().toString() + "/" + filename);
    }
}

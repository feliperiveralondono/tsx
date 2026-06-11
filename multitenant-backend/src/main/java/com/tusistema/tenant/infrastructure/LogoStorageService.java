package com.tusistema.tenant.infrastructure;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.core.io.buffer.DataBufferUtils;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Set;
import java.util.UUID;

@Service
public class LogoStorageService {

    private static final Logger log = LoggerFactory.getLogger(LogoStorageService.class);
    private static final long MAX_SIZE = 2 * 1024 * 1024;
    private static final Set<MediaType> ALLOWED_TYPES = Set.of(
            MediaType.IMAGE_PNG, MediaType.IMAGE_JPEG
    );
    private static final Path UPLOAD_DIR = Paths.get("uploads/logos");

    public LogoStorageService() {
        try {
            Files.createDirectories(UPLOAD_DIR);
        } catch (IOException e) {
            throw new RuntimeException("Could not create upload directory: " + UPLOAD_DIR, e);
        }
    }

    public Mono<String> store(String tenantSlug, MediaType contentType, Flux<DataBuffer> content) {
        if (contentType == null || !ALLOWED_TYPES.contains(contentType)) {
            return Mono.error(new IllegalArgumentException("Only PNG and JPG files are allowed"));
        }

        String ext = MediaType.IMAGE_PNG.equals(contentType) ? ".png" : ".jpg";
        String filename = tenantSlug + "_" + UUID.randomUUID().toString().substring(0, 8) + ext;
        Path targetFile = UPLOAD_DIR.resolve(filename);

        return DataBufferUtils.join(content)
                .flatMap(buffer -> {
                    byte[] bytes = new byte[buffer.readableByteCount()];
                    buffer.read(bytes);
                    DataBufferUtils.release(buffer);

                    if (bytes.length > MAX_SIZE) {
                        return Mono.error(
                                new IllegalArgumentException("File exceeds 2MB limit: " + bytes.length + " bytes")
                        );
                    }

                    try {
                        Files.createDirectories(UPLOAD_DIR);
                        Files.write(targetFile, bytes);
                        log.info("Logo saved locally: {}", targetFile);
                        return Mono.just("/logos/" + filename);
                    } catch (IOException e) {
                        return Mono.error(new RuntimeException("Failed to save logo file", e));
                    }
                });
    }

    public Mono<Void> delete(String logoUrl) {
        if (logoUrl == null || logoUrl.isBlank()) return Mono.empty();
        String relativePath = logoUrl.startsWith("/") ? logoUrl.substring(1) : logoUrl;
        String filename = relativePath.replace("logos/", "");
        Path file = UPLOAD_DIR.resolve(filename);
        try {
            return Mono.fromRunnable(() -> {
                try {
                    Files.deleteIfExists(file);
                    log.info("Deleted logo: {}", file);
                } catch (IOException e) {
                    log.warn("Could not delete logo: {}", file, e);
                }
            });
        } catch (Exception e) {
            log.warn("Could not delete logo {}: {}", logoUrl, e.getMessage());
            return Mono.empty();
        }
    }
}

package com.tusistema.controller;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.buffer.DataBufferUtils;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.codec.multipart.FilePart;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/v1/platform")
public class PlatformController {

    private static final Logger log = LoggerFactory.getLogger(PlatformController.class);
    private static final Path UPLOAD_DIR = Paths.get("uploads/logos");
    private static final long MAX_SIZE = 5 * 1024 * 1024;
    private static final Set<MediaType> ALLOWED_TYPES = Set.of(
            MediaType.IMAGE_PNG, MediaType.IMAGE_JPEG
    );

    public PlatformController() {
        try {
            Files.createDirectories(UPLOAD_DIR);
        } catch (IOException e) {
            throw new RuntimeException("Could not create upload directory: " + UPLOAD_DIR, e);
        }
    }

    @GetMapping("/config")
    public Mono<Map<String, String>> getConfig() {
        var result = new java.util.HashMap<String, String>();
        if (Files.exists(UPLOAD_DIR.resolve("platform_logo.png"))) {
            result.put("logoUrl", "/logos/platform_logo.png");
        }
        if (Files.exists(UPLOAD_DIR.resolve("platform_icon.png"))) {
            result.put("iconUrl", "/logos/platform_icon.png");
        }
        return Mono.just(java.util.Map.copyOf(result));
    }

    @PostMapping(value = "/logo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Mono<ResponseEntity<Map<String, String>>> uploadLogo(
            @RequestPart("file") Mono<FilePart> filePartMono
    ) {
        return saveFile(filePartMono, "platform_logo.png")
                .map(path -> ResponseEntity.ok(Map.of("logoUrl", "/logos/platform_logo.png")))
                .onErrorResume(e -> {
                    log.error("Error uploading platform logo: {}", e.getMessage(), e);
                    return Mono.just(ResponseEntity.<Map<String, String>>internalServerError().build());
                });
    }

    @PostMapping(value = "/icon", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Mono<ResponseEntity<Map<String, String>>> uploadIcon(
            @RequestPart("file") Mono<FilePart> filePartMono
    ) {
        return saveFile(filePartMono, "platform_icon.png")
                .map(path -> ResponseEntity.ok(Map.of("iconUrl", "/logos/platform_icon.png")))
                .onErrorResume(e -> {
                    log.error("Error uploading platform icon: {}", e.getMessage(), e);
                    return Mono.just(ResponseEntity.<Map<String, String>>internalServerError().build());
                });
    }

    private Mono<Path> saveFile(Mono<FilePart> filePartMono, String filename) {
        return filePartMono.flatMap(filePart -> {
            MediaType contentType = filePart.headers().getContentType();
            if (contentType == null || !ALLOWED_TYPES.contains(contentType)) {
                return Mono.error(new IllegalArgumentException("Only PNG and JPG files are allowed"));
            }

            Path target = UPLOAD_DIR.resolve(filename);

            return DataBufferUtils.join(filePart.content())
                    .flatMap(buffer -> {
                        byte[] bytes = new byte[buffer.readableByteCount()];
                        buffer.read(bytes);
                        DataBufferUtils.release(buffer);

                        if (bytes.length > MAX_SIZE) {
                            return Mono.error(
                                    new IllegalArgumentException("File exceeds 5MB limit: " + bytes.length + " bytes")
                            );
                        }

                        try {
                            Files.createDirectories(UPLOAD_DIR);
                            Files.write(target, bytes);
                            log.info("Platform file saved: {}", target);
                            return Mono.just(target);
                        } catch (IOException e) {
                            return Mono.error(new RuntimeException("Failed to save file", e));
                        }
                    });
        });
    }
}

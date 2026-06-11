package com.tusistema.project.application.port.out;

import org.springframework.core.io.buffer.DataBuffer;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.Duration;
import java.util.UUID;

public interface FileStoragePort {

    Mono<String> upload(String tenantId, UUID taskId, String fileName,
                        Flux<DataBuffer> content, String mimeType, long sizeBytes);

    Mono<String> generatePresignedUrl(String storageKey, Duration expiry);

    Mono<Void> delete(String storageKey);
}

package com.tusistema.project.infrastructure.storage;

import com.tusistema.infrastructure.S3StorageService;
import com.tusistema.project.application.port.out.FileStoragePort;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.core.io.buffer.DataBufferUtils;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.io.ByteArrayOutputStream;
import java.time.Duration;
import java.util.UUID;

@Component
@ConditionalOnProperty(name = "tsx.storage.type", havingValue = "s3", matchIfMissing = false)
public class S3FileStorageAdapter implements FileStoragePort {

    private final S3StorageService s3;

    public S3FileStorageAdapter(S3StorageService s3) {
        this.s3 = s3;
    }

    @Override
    public Mono<String> upload(String tenantId, UUID taskId, String fileName,
                               Flux<DataBuffer> content, String mimeType, long sizeBytes) {
        var storageKey = tenantId + "/" + taskId + "/" + UUID.randomUUID() + "-" + fileName;
        return content
            .map(buf -> {
                var bytes = new byte[buf.readableByteCount()];
                buf.read(bytes);
                DataBufferUtils.release(buf);
                return bytes;
            })
            .reduceWith(ByteArrayOutputStream::new, (baos, chunk) -> {
                try { baos.write(chunk); return baos; }
                catch (Exception e) { throw new RuntimeException("Failed to buffer upload chunk", e); }
            })
            .flatMap(baos -> s3.upload(storageKey, baos.toByteArray(), mimeType));
    }

    @Override
    public Mono<String> generatePresignedUrl(String storageKey, Duration expiry) {
        return Mono.fromCallable(() -> s3.presignedUrl(storageKey, expiry));
    }

    @Override
    public Mono<Void> delete(String storageKey) {
        return s3.delete(storageKey);
    }
}

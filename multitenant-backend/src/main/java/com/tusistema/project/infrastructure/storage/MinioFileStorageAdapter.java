package com.tusistema.project.infrastructure.storage;

import com.tusistema.project.application.port.out.FileStoragePort;
import io.minio.GetPresignedObjectUrlArgs;
import io.minio.MinioAsyncClient;
import io.minio.PutObjectArgs;
import io.minio.RemoveObjectArgs;
import io.minio.http.Method;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.core.io.buffer.DataBufferUtils;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.time.Duration;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

@Component
@org.springframework.boot.autoconfigure.condition.ConditionalOnProperty(name = "tsx.storage.type", havingValue = "minio", matchIfMissing = true)
public class MinioFileStorageAdapter implements FileStoragePort {

    private final MinioAsyncClient minioClient;
    private final StorageProperties properties;

    public MinioFileStorageAdapter(StorageProperties properties) {
        this.properties = properties;
        this.minioClient = MinioAsyncClient.builder()
            .endpoint(properties.getEndpoint())
            .credentials(properties.getAccessKey(), properties.getSecretKey())
            .build();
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
                try {
                    baos.write(chunk);
                    return baos;
                } catch (Exception e) {
                    throw new RuntimeException("Failed to buffer upload chunk", e);
                }
            })
            .flatMap(baos -> Mono.fromCallable(() -> {
                var inputStream = new ByteArrayInputStream(baos.toByteArray());
                minioClient.putObject(
                    PutObjectArgs.builder()
                        .bucket(properties.getBucketName())
                        .object(storageKey)
                        .stream(inputStream, baos.size(), -1)
                        .contentType(mimeType)
                        .build()
                ).get();
                return storageKey;
            }));
    }

    @Override
    public Mono<String> generatePresignedUrl(String storageKey, Duration expiry) {
        try {
            var url = minioClient.getPresignedObjectUrl(
                GetPresignedObjectUrlArgs.builder()
                    .bucket(properties.getBucketName())
                    .object(storageKey)
                    .method(Method.GET)
                    .expiry((int) expiry.toSeconds(), TimeUnit.SECONDS)
                    .build()
            );
            return Mono.just(url);
        } catch (Exception e) {
            return Mono.error(e);
        }
    }

    @Override
    public Mono<Void> delete(String storageKey) {
        return Mono.fromRunnable(() -> {
            try {
                minioClient.removeObject(
                    RemoveObjectArgs.builder()
                        .bucket(properties.getBucketName())
                        .object(storageKey)
                        .build()
                ).get();
            } catch (Exception e) {
                throw new RuntimeException("Failed to delete from MinIO", e);
            }
        });
    }
}

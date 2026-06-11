package com.tusistema.ticket.infrastructure;

import com.tusistema.infrastructure.S3StorageService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.core.io.buffer.DataBufferUtils;
import org.springframework.http.codec.multipart.FilePart;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.time.Duration;
import java.util.Set;
import java.util.UUID;

@Service
public class TicketAttachmentStorageService {

    private static final Logger log = LoggerFactory.getLogger(TicketAttachmentStorageService.class);
    private static final Set<String> ALLOWED_TYPES = Set.of(
            "image/jpeg", "image/png", "image/gif", "image/webp",
            "application/pdf",
            "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );
    private static final long MAX_FILE_SIZE = 10 * 1024 * 1024;

    private final S3StorageService s3StorageService;

    public TicketAttachmentStorageService(S3StorageService s3StorageService) {
        this.s3StorageService = s3StorageService;
    }

    public Mono<StoredFile> store(String tenantSlug, FilePart filePart) {
        String originalName = filePart.filename();
        String contentType = filePart.headers().getContentType() != null
                ? filePart.headers().getContentType().toString() : "application/octet-stream";

        if (!ALLOWED_TYPES.contains(contentType)) {
            return Mono.error(new IllegalArgumentException(
                    "Tipo de archivo no permitido: " + contentType
                            + ". Solo se permiten imágenes (JPEG, PNG, GIF, WebP), PDF y documentos Word."));
        }

        String extension = "";
        int dotIndex = originalName.lastIndexOf('.');
        if (dotIndex > 0) {
            extension = originalName.substring(dotIndex);
        }
        String storedName = UUID.randomUUID().toString() + extension;
        String key = "attachments/" + tenantSlug + "/" + storedName;

        return filePart.content()
                .reduceWith(
                        () -> {
                            byte[] acc = new byte[0];
                            return acc;
                        },
                        (acc, buffer) -> {
                            byte[] bytes = new byte[acc.length + buffer.readableByteCount()];
                            System.arraycopy(acc, 0, bytes, 0, acc.length);
                            buffer.read(bytes, acc.length, buffer.readableByteCount());
                            DataBufferUtils.release(buffer);
                            return bytes;
                        }
                )
                .flatMap(bytes -> {
                    if (bytes.length > MAX_FILE_SIZE) {
                        return Mono.error(new IllegalArgumentException(
                                "El archivo excede el tamaño máximo de 10MB"));
                    }
                    return s3StorageService.upload(key, bytes, contentType)
                            .timeout(Duration.ofSeconds(15))
                            .map(s3key -> {
                                String url = "/" + s3key;
                                log.info("Stored attachment: {} -> {} ({} bytes)", originalName, storedName, bytes.length);
                                return new StoredFile(storedName, originalName, contentType, (long) bytes.length, url);
                            });
                });
    }

    public record StoredFile(String storedName, String originalName, String mimeType,
                              long size, String url) {}
}

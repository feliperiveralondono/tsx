package com.tusistema.project.infrastructure.storage;

import com.tusistema.project.application.port.out.FileMagicBytesValidationPort;
import org.apache.tika.Tika;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.core.io.buffer.DataBufferUtils;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.Set;

@Component
public class TikaFileMagicBytesValidationAdapter implements FileMagicBytesValidationPort {

    private static final Set<String> ALLOWED_MIME_TYPES = Set.of(
        "application/pdf",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "image/png",
        "image/jpeg",
        "image/webp",
        "image/gif"
    );

    private static final int MAGIC_BYTES_LIMIT = 8192;

    private final Tika tika;

    public TikaFileMagicBytesValidationAdapter() {
        this.tika = new Tika();
    }

    @Override
    public Mono<Boolean> isValid(Flux<DataBuffer> content, String declaredMimeType) {
        return DataBufferUtils.join(content.take(1))
            .map(buf -> {
                var bytes = new byte[Math.min(buf.readableByteCount(), MAGIC_BYTES_LIMIT)];
                buf.read(bytes);
                DataBufferUtils.release(buf);
                var detected = tika.detect(bytes);
                return ALLOWED_MIME_TYPES.contains(detected) && detected.equals(declaredMimeType);
            });
    }

    @Override
    public Set<String> getAllowedMimeTypes() {
        return ALLOWED_MIME_TYPES;
    }
}

package com.tusistema.project.application.port.in;

import com.tusistema.project.domain.model.TaskAttachment;
import org.springframework.core.io.buffer.DataBuffer;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.UUID;

public interface UploadAttachmentUseCase {

    record UploadAttachmentCommand(
        UUID taskId,
        String originalFileName,
        String declaredMimeType,
        long sizeBytes,
        Flux<DataBuffer> content
    ) {}

    Mono<TaskAttachment> upload(UploadAttachmentCommand command);
}

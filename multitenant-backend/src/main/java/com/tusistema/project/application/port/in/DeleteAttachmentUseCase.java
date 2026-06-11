package com.tusistema.project.application.port.in;

import reactor.core.publisher.Mono;

import java.util.UUID;

public interface DeleteAttachmentUseCase {

    Mono<Void> deleteAttachment(UUID attachmentId);
}

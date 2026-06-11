package com.tusistema.project.application.port.in;

import reactor.core.publisher.Mono;

import java.util.UUID;

public interface GenerateAttachmentUrlUseCase {

    Mono<String> generateUrl(UUID attachmentId);
}

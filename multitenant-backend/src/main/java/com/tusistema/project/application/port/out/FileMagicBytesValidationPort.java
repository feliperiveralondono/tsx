package com.tusistema.project.application.port.out;

import org.springframework.core.io.buffer.DataBuffer;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.Set;

public interface FileMagicBytesValidationPort {

    Mono<Boolean> isValid(Flux<DataBuffer> content, String declaredMimeType);

    Set<String> getAllowedMimeTypes();
}

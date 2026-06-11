package com.tusistema.project.application.port.in;

import reactor.core.publisher.Mono;

import java.util.UUID;

public interface RemoveMemberUseCase {

    Mono<Void> removeMember(UUID projectId, String userId);
}

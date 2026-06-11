package com.tusistema.project.application.port.in;

import com.tusistema.project.domain.model.TaskTimeEntry;
import reactor.core.publisher.Mono;

import java.util.UUID;

public interface LogTimeUseCase {

    record LogTimeCommand(
        UUID taskId,
        String userId,
        Integer timeSpentMinutes,
        String comment
    ) {}

    Mono<TaskTimeEntry> logTime(LogTimeCommand command);
}

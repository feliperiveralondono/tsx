package com.tusistema.project.application.port.in;

import com.tusistema.project.domain.model.Sprint;
import reactor.core.publisher.Mono;

import java.time.LocalDate;
import java.util.UUID;

public interface CreateSprintUseCase {

    record CreateSprintCommand(UUID projectId, String name, String goal,
                                LocalDate startDate, LocalDate endDate) {}

    Mono<Sprint> createSprint(CreateSprintCommand command);
}

package com.tusistema.project.application.port.in;

import com.tusistema.project.domain.model.ProjectTask;
import reactor.core.publisher.Mono;

import java.util.UUID;

public interface ConvertTicketToUserStoryUseCase {

    record ConvertTicketCommand(UUID taskId, String externalTicketId,
                                 String newTitle, String newDescription) {}

    Mono<ProjectTask> convertTicket(ConvertTicketCommand command);
}

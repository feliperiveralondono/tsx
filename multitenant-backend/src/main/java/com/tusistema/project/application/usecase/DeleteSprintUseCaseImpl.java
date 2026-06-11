package com.tusistema.project.application.usecase;

import com.tusistema.project.application.port.in.DeleteSprintUseCase;
import com.tusistema.project.application.port.out.ProjectTaskRepositoryPort;
import com.tusistema.project.application.port.out.SprintRepositoryPort;
import com.tusistema.project.domain.exception.SprintHasTasksException;
import com.tusistema.project.domain.exception.SprintNotFoundException;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.util.UUID;

@Service
public class DeleteSprintUseCaseImpl implements DeleteSprintUseCase {

    private final SprintRepositoryPort sprintRepository;
    private final ProjectTaskRepositoryPort taskRepository;

    public DeleteSprintUseCaseImpl(SprintRepositoryPort sprintRepository,
                                   ProjectTaskRepositoryPort taskRepository) {
        this.sprintRepository = sprintRepository;
        this.taskRepository = taskRepository;
    }

    @Override
    public Mono<Void> deleteSprint(UUID sprintId, String tenantId) {
        return sprintRepository.findByIdAndTenantId(sprintId, tenantId)
            .switchIfEmpty(Mono.error(new SprintNotFoundException(sprintId, tenantId)))
            .flatMap(sprint ->
                taskRepository.countBySprintIdAndTenantId(sprintId, tenantId)
                    .flatMap(count -> {
                        if (count > 0) {
                            return Mono.error(new SprintHasTasksException(sprintId, count.intValue()));
                        }
                        return sprintRepository.deleteById(sprintId);
                    })
            );
    }
}

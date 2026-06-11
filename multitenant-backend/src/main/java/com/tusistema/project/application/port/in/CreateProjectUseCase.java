package com.tusistema.project.application.port.in;

import com.tusistema.project.domain.model.Project;
import reactor.core.publisher.Mono;

import java.time.LocalDate;

public interface CreateProjectUseCase {

    record CreateProjectCommand(String name, String description,
                                String visibility, LocalDate startDate,
                                LocalDate dueDate) {}

    Mono<Project> createProject(CreateProjectCommand command);
}

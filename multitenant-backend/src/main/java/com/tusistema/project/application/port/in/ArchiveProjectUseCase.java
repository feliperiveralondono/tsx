package com.tusistema.project.application.port.in;

import com.tusistema.project.domain.model.Project;
import reactor.core.publisher.Mono;

import java.util.UUID;

public interface ArchiveProjectUseCase {

    Mono<Project> archiveProject(UUID projectId);
}

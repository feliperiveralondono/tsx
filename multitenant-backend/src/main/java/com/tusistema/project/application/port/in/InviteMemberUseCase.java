package com.tusistema.project.application.port.in;

import com.tusistema.project.domain.model.ProjectMember;
import com.tusistema.project.domain.model.enums.ProjectRole;
import reactor.core.publisher.Mono;

import java.util.UUID;

public interface InviteMemberUseCase {

    record InviteMemberCommand(UUID projectId, String userId, ProjectRole role) {}

    Mono<ProjectMember> inviteMember(InviteMemberCommand command);
}

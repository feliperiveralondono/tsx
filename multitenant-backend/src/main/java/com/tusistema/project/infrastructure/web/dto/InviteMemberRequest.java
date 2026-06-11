package com.tusistema.project.infrastructure.web.dto;

import com.tusistema.project.domain.model.enums.ProjectRole;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record InviteMemberRequest(
    @NotBlank String userId,
    @NotNull ProjectRole role
) {}

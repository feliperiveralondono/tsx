package com.tusistema.project.infrastructure.web.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ConvertTicketRequest(
    @NotBlank String externalTicketId,
    @NotBlank String newTitle,
    @Size(max = 2000) String newDescription
) {}

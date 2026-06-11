package com.tusistema.ticket.infrastructure.web;

import jakarta.validation.constraints.NotBlank;

public record CreateTicketRequest(
    @NotBlank(message = "El título es obligatorio")
    String title,

    String description,

    @NotBlank(message = "La prioridad es obligatoria")
    String priority
) {}

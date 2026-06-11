package com.tusistema.ticket.infrastructure.web;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record CreatePublicTicketRequest(
    @NotBlank(message = "El nombre es obligatorio")
    String name,

    @Email(message = "El correo no es válido")
    @NotBlank(message = "El correo es obligatorio")
    String email,

    @NotBlank(message = "El título es obligatorio")
    String title,

    String description,

    @NotBlank(message = "La prioridad es obligatoria")
    String priority
) {}

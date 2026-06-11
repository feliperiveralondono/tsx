package com.tusistema.controller;

import com.tusistema.user.ForgotPasswordRequest;
import com.tusistema.user.PasswordResetService;
import com.tusistema.user.ResetPasswordRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Mono;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final PasswordResetService passwordResetService;

    public AuthController(PasswordResetService passwordResetService) {
        this.passwordResetService = passwordResetService;
    }

    @PostMapping("/forgot-password")
    @ResponseStatus(HttpStatus.OK)
    public Mono<Map<String, String>> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        return passwordResetService.forgotPassword(request)
                .thenReturn(Map.of("message", "Si el correo existe, recibirás un enlace de recuperación"))
                .onErrorResume(e -> Mono.just(Map.of("message", "Si el correo existe, recibirás un enlace de recuperación")));
    }

    @PatchMapping("/reset-password")
    @ResponseStatus(HttpStatus.OK)
    public Mono<Void> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        return passwordResetService.resetPassword(request)
                .onErrorResume(e -> {
                    if (e instanceof SecurityException se) {
                        return Mono.error(new ResponseStatusException(HttpStatus.BAD_REQUEST, se.getMessage()));
                    }
                    return Mono.error(new ResponseStatusException(HttpStatus.BAD_REQUEST, "Error al restablecer la contraseña"));
                });
    }

    @ExceptionHandler(ResponseStatusException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Mono<Map<String, String>> handleResponseStatusException(ResponseStatusException e) {
        return Mono.just(Map.of("message", e.getReason()));
    }
}

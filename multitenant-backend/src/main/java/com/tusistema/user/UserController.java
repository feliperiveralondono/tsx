package com.tusistema.user;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Mono;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/users")
public class UserController {

    private final UserInviteService userInviteService;

    public UserController(UserInviteService userInviteService) {
        this.userInviteService = userInviteService;
    }

    @PostMapping("/invite")
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<UserInviteService.InviteResult> invite(@Valid @RequestBody InviteRequest request) {
        return userInviteService.invite(request);
    }

    @PatchMapping("/activate")
    @ResponseStatus(HttpStatus.OK)
    public Mono<Void> activate(@Valid @RequestBody ActivationRequest request) {
        return userInviteService.activate(request)
                .onErrorResume(e -> {
                    if (e instanceof SecurityException se) {
                        return Mono.error(new ResponseStatusException(HttpStatus.BAD_REQUEST, se.getMessage()));
                    }
                    return Mono.error(new ResponseStatusException(
                            HttpStatus.BAD_REQUEST, "Error al activar la cuenta. El enlace podría haber expirado."));
                });
    }

    @ExceptionHandler(ResponseStatusException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Mono<Map<String, String>> handleResponseStatusException(ResponseStatusException e) {
        return Mono.just(Map.of("message", e.getReason()));
    }
}

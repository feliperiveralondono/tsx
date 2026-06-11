package com.tusistema.auth;

import com.tusistema.model.AuthRequest;
import com.tusistema.model.AuthResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/auth")
public class AuthenticationController {

    private final AuthUserDetailsService userDetailsService;
    private final JWTUtil jwtUtil;
    private final PasswordEncoder passwordEncoder;

    public AuthenticationController(
            AuthUserDetailsService userDetailsService,
            JWTUtil jwtUtil,
            PasswordEncoder passwordEncoder
    ) {
        this.userDetailsService = userDetailsService;
        this.jwtUtil = jwtUtil;
        this.passwordEncoder = passwordEncoder;
    }

    @PostMapping("/login")
    public Mono<ResponseEntity<AuthResponse>> login(@Valid @RequestBody AuthRequest request) {
        return userDetailsService.findByUsername(request.username(), request.tenantAlias())
            .flatMap(userDetails -> {
                if (!passwordEncoder.matches(request.password(), userDetails.getPassword())) {
                    return Mono.error(new SecurityException("Invalid credentials"));
                }
                return jwtUtil.generateToken(
                    userDetails.getUsername(),
                    request.tenantAlias(),
                    userDetails.getAuthorities().stream()
                        .map(a -> a.getAuthority().replace("ROLE_", ""))
                        .toList()
                ).map(token -> ResponseEntity.ok(new AuthResponse(
                    token,
                    userDetails.getUsername(),
                    request.tenantAlias(),
                    userDetails.getAuthorities().stream()
                        .map(a -> a.getAuthority().replace("ROLE_", ""))
                        .toList()
                )));
            })
            .onErrorResume(SecurityException.class, e ->
                Mono.just(ResponseEntity.status(HttpStatus.UNAUTHORIZED).build())
            );
    }
}

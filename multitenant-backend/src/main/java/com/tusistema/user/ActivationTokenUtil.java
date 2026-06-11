package com.tusistema.user;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Mono;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

@Component
public class ActivationTokenUtil {

    private final SecretKey key;

    public ActivationTokenUtil(@Value("${jwt.secret}") String secret) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    public Mono<String> generate(long userId, String schema, String tenantId) {
        return Mono.fromCallable(() ->
            Jwts.builder()
                .subject(String.valueOf(userId))
                .claim("schema", schema)
                .claim("tenantId", tenantId)
                .claim("type", "activation")
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + 86_400_000))
                .signWith(key)
                .compact()
        );
    }

    public Mono<String> generatePasswordReset(long userId, String schema, String tenantId) {
        return Mono.fromCallable(() ->
            Jwts.builder()
                .subject(String.valueOf(userId))
                .claim("schema", schema)
                .claim("tenantId", tenantId)
                .claim("type", "password_reset")
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + 86_400_000))
                .signWith(key)
                .compact()
        );
    }

    public Mono<Claims> validate(String token) {
        return Mono.fromCallable(() ->
            Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload()
        ).onErrorMap(JwtException.class, e ->
            new SecurityException("Invalid activation token")
        );
    }
}

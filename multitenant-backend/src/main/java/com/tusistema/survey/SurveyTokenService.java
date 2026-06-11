package com.tusistema.survey;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;

@Service
public class SurveyTokenService {

    private final SecretKey key;
    private final long expirationSeconds;

    public SurveyTokenService(@Value("${jwt.secret}") String secret,
                               @Value("${survey.token.expiration-seconds:604800}") long expirationSeconds) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expirationSeconds = expirationSeconds;
    }

    public String generateToken(String tenantId, long ticketId) {
        String tokenId = UUID.randomUUID().toString();
        Instant now = Instant.now();
        Instant expiresAt = now.plusSeconds(expirationSeconds);

        return Jwts.builder()
                .id(tokenId)
                .subject(String.valueOf(ticketId))
                .issuer("tsx-survey")
                .claim("tenantId", tenantId)
                .issuedAt(Date.from(now))
                .expiration(Date.from(expiresAt))
                .signWith(key)
                .compact();
    }

    public Mono<SurveyToken> validateToken(String token) {
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(key)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();

            String tenantId = claims.get("tenantId", String.class);
            long ticketId = Long.parseLong(claims.getSubject());
            String tokenId = claims.getId();

            if (claims.getExpiration().before(new Date())) {
                return Mono.error(new RuntimeException("Survey token expired"));
            }

            return Mono.just(new SurveyToken(tokenId, tenantId, ticketId));
        } catch (Exception e) {
            return Mono.error(new RuntimeException("Invalid survey token: " + e.getMessage()));
        }
    }

    public record SurveyToken(String tokenId, String tenantId, long ticketId) {}
}

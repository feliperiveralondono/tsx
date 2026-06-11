package com.tusistema.infrastructure;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.core.io.buffer.DataBufferFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;

@Component
@ConditionalOnProperty("aws.s3.bucket")
public class S3ProxyHandler implements WebFilter {

    private static final Logger log = LoggerFactory.getLogger(S3ProxyHandler.class);

    private final S3Client s3Client;
    private final String bucket;

    public S3ProxyHandler(S3Client s3Client,
                           @org.springframework.beans.factory.annotation.Value("${aws.s3.bucket}") String bucket) {
        this.s3Client = s3Client;
        this.bucket = bucket;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        String path = exchange.getRequest().getPath().value();

        if (!path.startsWith("/logos/") && !path.startsWith("/attachments/")) {
            return chain.filter(exchange);
        }

        String key = URLDecoder.decode(path.substring(1), StandardCharsets.UTF_8);
        log.info("Serving from S3: bucket={}, key={}", bucket, key);

        return serveFromS3(exchange, chain, key);
    }

    private Mono<Void> serveFromS3(ServerWebExchange exchange, WebFilterChain chain, String key) {
        ServerHttpResponse response = exchange.getResponse();
        DataBufferFactory bufferFactory = response.bufferFactory();

        return Mono.fromCallable(() -> {
            GetObjectRequest getRequest = GetObjectRequest.builder()
                    .bucket(bucket)
                    .key(key)
                    .build();

            var s3Response = s3Client.getObject(getRequest);
            String contentType = s3Response.response().contentType();
            if (contentType == null) contentType = "application/octet-stream";
            byte[] bytes = s3Response.readAllBytes();
            return new S3Result(contentType, bytes);
        })
        .subscribeOn(Schedulers.boundedElastic())
        .flatMap(result -> {
            response.setStatusCode(HttpStatus.OK);
            response.getHeaders().setContentType(MediaType.parseMediaType(result.contentType));
            response.getHeaders().setContentLength(result.bytes.length);
            response.getHeaders().add("Cache-Control", "public, max-age=31536000");
            DataBuffer buffer = bufferFactory.wrap(result.bytes);
            return response.writeWith(Mono.just(buffer));
        })
        .onErrorResume(NoSuchKeyException.class, e -> {
            log.warn("S3 key not found, falling back to local storage: {}", key);
            return chain.filter(exchange);
        })
        .onErrorResume(e -> {
            log.error("Error serving from S3: {} - {}", key, e.getMessage());
            response.setStatusCode(HttpStatus.INTERNAL_SERVER_ERROR);
            return response.setComplete();
        });
    }

    private record S3Result(String contentType, byte[] bytes) {}
}

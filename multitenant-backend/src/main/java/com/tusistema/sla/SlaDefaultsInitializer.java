package com.tusistema.sla;

import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ClassPathResource;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Component;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.stream.Collectors;

@Component
public class SlaDefaultsInitializer {

    private static final Logger log = LoggerFactory.getLogger(SlaDefaultsInitializer.class);
    private final DatabaseClient databaseClient;

    public SlaDefaultsInitializer(DatabaseClient databaseClient) {
        this.databaseClient = databaseClient;
    }

    @PostConstruct
    public void init() {
        try {
            var resource = new ClassPathResource("sql/sla-defaults.sql");
            try (var reader = new BufferedReader(
                    new InputStreamReader(resource.getInputStream(), StandardCharsets.UTF_8))) {
                String sql = reader.lines().collect(Collectors.joining("\n"));
                databaseClient.sql(sql).fetch().rowsUpdated()
                        .block(Duration.ofSeconds(15));
                log.info("public.sla_defaults table initialized");
            }
        } catch (Exception e) {
            log.error("Failed to initialize public.sla_defaults: {}", e.getMessage());
            throw new IllegalStateException("Failed to initialize SLA defaults", e);
        }
    }
}

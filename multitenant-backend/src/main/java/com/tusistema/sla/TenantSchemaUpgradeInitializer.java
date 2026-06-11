package com.tusistema.sla;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.Duration;

@Component
public class TenantSchemaUpgradeInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(TenantSchemaUpgradeInitializer.class);
    private final DatabaseClient databaseClient;

    public TenantSchemaUpgradeInitializer(DatabaseClient databaseClient) {
        this.databaseClient = databaseClient;
    }

    @Override
    public void run(String... args) {
        log.info("Checking tenant schemas for missing SLA/calendar tables...");

        listTenantSchemas()
                .flatMap(this::upgradeSchema)
                .then()
                .block(Duration.ofSeconds(30));

        log.info("Tenant schema upgrade complete");
    }

    private Flux<String> listTenantSchemas() {
        return databaseClient.sql("""
                SELECT schema_name FROM information_schema.schemata
                WHERE schema_name NOT IN ('public', 'information_schema', 'pg_catalog', 'pg_toast')
                """)
                .fetch()
                .all()
                .map(row -> (String) row.get("schema_name"));
    }

    private Mono<Void> upgradeSchema(String schema) {
        String createPolicies = "CREATE TABLE IF NOT EXISTS " + schema
                + ".sla_policies ("
                + "id BIGSERIAL PRIMARY KEY, "
                + "priority VARCHAR(20) NOT NULL UNIQUE, "
                + "response_time_minutes INTEGER NOT NULL, "
                + "resolution_time_minutes INTEGER NOT NULL, "
                + "created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, "
                + "updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP"
                + ")";

        String createCalendar = "CREATE TABLE IF NOT EXISTS " + schema
                + ".business_calendar ("
                + "id INTEGER PRIMARY KEY DEFAULT 1, "
                + "config TEXT NOT NULL DEFAULT '{}', "
                + "updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, "
                + "CONSTRAINT single_row CHECK (id = 1)"
                + ")";

        String seedCalendar = "INSERT INTO " + schema
                + ".business_calendar (id, config) VALUES (1, '{}') ON CONFLICT (id) DO NOTHING";

        return databaseClient.sql(createPolicies).fetch().rowsUpdated()
                .then(databaseClient.sql(createCalendar).fetch().rowsUpdated())
                .then(databaseClient.sql(seedCalendar).fetch().rowsUpdated())
                .doOnSuccess(v -> log.info("Upgraded schema {}", schema))
                .then();
    }
}

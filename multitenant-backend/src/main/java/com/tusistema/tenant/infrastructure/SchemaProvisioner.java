package com.tusistema.tenant.infrastructure;

import com.tusistema.tenant.domain.SchemaProvisionerPort;
import com.tusistema.tenant.domain.Tenant;
import org.springframework.core.io.ClassPathResource;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Mono;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.stream.Collectors;

@Component
public class SchemaProvisioner implements SchemaProvisionerPort {

    private final DatabaseClient databaseClient;
    private final String baseScript;

    public SchemaProvisioner(DatabaseClient databaseClient) {
        this.databaseClient = databaseClient;
        this.baseScript = loadScript();
    }

    @Override
    public Mono<Void> provision(Tenant tenant) {
        String schema = tenant.schemaName();
        String qualifiedScript = baseScript
                .replaceAll("CREATE TABLE (IF NOT EXISTS )?", "CREATE TABLE IF NOT EXISTS " + schema + ".")
                .replaceAll("INSERT INTO", "INSERT INTO " + schema + ".");

        return databaseClient.sql("CREATE SCHEMA IF NOT EXISTS " + schema)
                .fetch()
                .rowsUpdated()
                .then(databaseClient.sql(qualifiedScript).fetch().rowsUpdated())
                .then();
    }

    private String loadScript() {
        try {
            var resource = new ClassPathResource("sql/schema-base.sql");
            try (var reader = new BufferedReader(
                    new InputStreamReader(resource.getInputStream(), StandardCharsets.UTF_8))) {
                return reader.lines().collect(Collectors.joining("\n"));
            }
        } catch (Exception e) {
            throw new IllegalStateException("Failed to load schema-base.sql", e);
        }
    }
}

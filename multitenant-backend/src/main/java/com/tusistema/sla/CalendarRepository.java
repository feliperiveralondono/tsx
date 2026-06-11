package com.tusistema.sla;

import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Mono;

@Repository
public class CalendarRepository {

    private final DatabaseClient databaseClient;

    public CalendarRepository(DatabaseClient databaseClient) {
        this.databaseClient = databaseClient;
    }

    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(CalendarRepository.class);

    public Mono<String> findConfig(String schema) {
        return databaseClient.sql(String.format(
                "SELECT config FROM %s.business_calendar WHERE id = 1", schema))
                .fetch()
                .one()
                .map(row -> {
                    String config = (String) row.get("config");
                    log.info("findConfig for {} returned: {}", schema, config);
                    return config;
                });
    }

    public Mono<Void> save(String schema, String configJson) {
        String escaped = configJson.replace("'", "''");
        String updateSql = String.format(
                "UPDATE %s.business_calendar SET config = '%s', updated_at = CURRENT_TIMESTAMP WHERE id = 1",
                schema, escaped);
        String insertSql = String.format(
                "INSERT INTO %s.business_calendar (id, config) VALUES (1, '%s')",
                schema, escaped);
        return databaseClient.sql(updateSql)
                .fetch()
                .rowsUpdated()
                .flatMap(updated -> {
                    log.info("save UPDATE for {} affected {} rows", schema, updated);
                    if (updated == 0) {
                        log.info("save INSERT for {} with config length {}", schema, configJson.length());
                        return databaseClient.sql(insertSql)
                                .fetch()
                                .rowsUpdated()
                                .doOnNext(inserted -> log.info("save INSERT for {} affected {} rows", schema, inserted))
                                .then();
                    }
                    return Mono.empty();
                });
    }
}

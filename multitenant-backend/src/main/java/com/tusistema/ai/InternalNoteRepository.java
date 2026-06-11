package com.tusistema.ai;

import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Mono;

@Repository
public class InternalNoteRepository {

    private final DatabaseClient databaseClient;

    public InternalNoteRepository(DatabaseClient databaseClient) {
        this.databaseClient = databaseClient;
    }

    public Mono<Void> saveAiGenerated(String schema, String content) {
        return databaseClient.sql("""
                INSERT INTO %s.internal_notes (content, author, is_ai_generated, created_at)
                VALUES (:content, 'AI', true, NOW())
                """.formatted(schema))
                .bind("content", content)
                .fetch()
                .rowsUpdated()
                .then();
    }
}

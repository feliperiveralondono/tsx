package com.tusistema.config;

import io.r2dbc.spi.Connection;
import io.r2dbc.spi.ConnectionFactory;
import io.r2dbc.spi.ConnectionFactoryMetadata;
import org.reactivestreams.Publisher;
import reactor.core.publisher.Mono;
import reactor.util.context.ContextView;

public class SchemaAwareConnectionFactory implements ConnectionFactory {

    private final ConnectionFactory delegate;

    public SchemaAwareConnectionFactory(ConnectionFactory delegate) {
        this.delegate = delegate;
    }

    @Override
    public Publisher<? extends Connection> create() {
        return Mono.deferContextual(ctx ->
                Mono.from(delegate.create())
                        .flatMap(conn -> setSearchPath(conn, ctx))
        );
    }

    @Override
    public ConnectionFactoryMetadata getMetadata() {
        return delegate.getMetadata();
    }

    private Mono<Connection> setSearchPath(Connection conn, ContextView ctx) {
        String tenantId = ctx.<String>getOrEmpty(TenantContext.TENANT_ID_KEY).orElse(null);
        if (tenantId == null) {
            return Mono.just(conn);
        }
        return resolveSchema(conn, tenantId)
                .flatMap(schema -> Mono.from(conn.createStatement(
                        "SET search_path TO " + schema + ", public")
                        .execute()))
                .flatMap(r -> Mono.from(r.getRowsUpdated()))
                .then(Mono.just(conn));
    }

    private Mono<String> resolveSchema(Connection conn, String tenantId) {
        return Mono.from(conn.createStatement(
                        "SELECT schema FROM public.tenants WHERE tenant_id = $1 OR slug = $1 LIMIT 1")
                .bind("$1", tenantId)
                .execute())
                .flatMap(result -> Mono.from(result.map((row, meta) -> row.get("schema", String.class))))
                .defaultIfEmpty("tenant_" + tenantId);
    }
}

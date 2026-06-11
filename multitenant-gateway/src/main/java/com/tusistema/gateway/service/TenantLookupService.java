package com.tusistema.gateway.service;

import com.tusistema.gateway.model.TenantMapping;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.util.concurrent.ConcurrentHashMap;

@Service
public class TenantLookupService {

    private final DatabaseClient databaseClient;
    private final ConcurrentHashMap<String, TenantMapping> cache = new ConcurrentHashMap<>();

    public TenantLookupService(DatabaseClient databaseClient) {
        this.databaseClient = databaseClient;
    }

    public Mono<TenantMapping> resolve(String subdomain) {
        TenantMapping cached = cache.get(subdomain);
        if (cached != null) {
            return Mono.just(cached);
        }
        return lookupDatabase(subdomain)
                .doOnNext(mapping -> cache.put(subdomain, mapping));
    }

    private Mono<TenantMapping> lookupDatabase(String subdomain) {
        return databaseClient.sql("""
                SELECT slug, schema, status FROM public.tenants WHERE slug = :slug
                """)
            .bind("slug", subdomain)
            .fetch()
            .one()
            .map(row -> new TenantMapping(
                    subdomain,
                    (String) row.get("slug"),
                    (String) row.get("schema"),
                    "ACTIVE".equals(row.get("status"))
            ))
            .defaultIfEmpty(new TenantMapping(subdomain, null, null, false));
    }

    public void evict(String subdomain) {
        cache.remove(subdomain);
    }
}

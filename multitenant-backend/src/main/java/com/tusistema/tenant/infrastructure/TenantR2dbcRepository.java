package com.tusistema.tenant.infrastructure;

import com.tusistema.tenant.domain.Slug;
import com.tusistema.tenant.domain.Tenant;
import com.tusistema.tenant.domain.TenantRepository;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Mono;

@Repository
public class TenantR2dbcRepository implements TenantRepository {

    private final DatabaseClient databaseClient;

    public TenantR2dbcRepository(DatabaseClient databaseClient) {
        this.databaseClient = databaseClient;
    }

    @Override
    public Mono<Tenant> save(Tenant tenant) {
        if (tenant.id() == null) {
            return insert(tenant);
        }
        return update(tenant);
    }

    private Mono<Tenant> insert(Tenant tenant) {
        var spec = databaseClient.sql("""
                INSERT INTO public.tenants (nombre, slug, pais, idioma, moneda, zona_horaria, logo_url, status, storage_used_bytes, storage_quota_bytes)
                VALUES (:nombre, :slug, :pais, :idioma, :moneda, :zonaHoraria, :logoUrl, :status, :storageUsedBytes, :storageQuotaBytes)
                RETURNING id, nombre, slug, pais, idioma, moneda, zona_horaria, logo_url, status, storage_used_bytes, storage_quota_bytes
                """)
            .bind("nombre", tenant.nombre())
            .bind("slug", tenant.slug().value())
            .bind("status", tenant.status().name())
            .bind("storageUsedBytes", tenant.storageUsedBytes() != null ? tenant.storageUsedBytes() : 0L)
            .bind("storageQuotaBytes", tenant.storageQuotaBytes() != null ? tenant.storageQuotaBytes() : 5_368_709_120L);
        spec = bind(spec, "pais", tenant.pais());
        spec = bind(spec, "idioma", tenant.idioma());
        spec = bind(spec, "moneda", tenant.moneda());
        spec = bind(spec, "zonaHoraria", tenant.zonaHoraria());
        spec = bind(spec, "logoUrl", tenant.logoUrl());
        return spec.fetch().one().map(this::toTenant);
    }

    private Mono<Tenant> update(Tenant tenant) {
        var spec = databaseClient.sql("""
                UPDATE public.tenants
                SET nombre = :nombre, pais = :pais, idioma = :idioma,
                    moneda = :moneda, zona_horaria = :zonaHoraria,
                    logo_url = :logoUrl, status = :status,
                    storage_used_bytes = :storageUsedBytes,
                    storage_quota_bytes = :storageQuotaBytes
                WHERE id = :id
                RETURNING id, nombre, slug, pais, idioma, moneda, zona_horaria, logo_url, status, storage_used_bytes, storage_quota_bytes
                """)
            .bind("id", tenant.id())
            .bind("nombre", tenant.nombre())
            .bind("status", tenant.status().name())
            .bind("storageUsedBytes", tenant.storageUsedBytes() != null ? tenant.storageUsedBytes() : 0L)
            .bind("storageQuotaBytes", tenant.storageQuotaBytes() != null ? tenant.storageQuotaBytes() : 5_368_709_120L);
        spec = bind(spec, "pais", tenant.pais());
        spec = bind(spec, "idioma", tenant.idioma());
        spec = bind(spec, "moneda", tenant.moneda());
        spec = bind(spec, "zonaHoraria", tenant.zonaHoraria());
        spec = bind(spec, "logoUrl", tenant.logoUrl());
        return spec.fetch().one().map(this::toTenant);
    }

    private DatabaseClient.GenericExecuteSpec bind(DatabaseClient.GenericExecuteSpec spec, String name, String value) {
        if (value != null) {
            return spec.bind(name, value);
        }
        return spec.bindNull(name, String.class);
    }

    @Override
    public Mono<Tenant> findById(Long id) {
        return databaseClient.sql("SELECT * FROM public.tenants WHERE id = :id")
            .bind("id", id)
            .fetch()
            .one()
            .map(this::toTenant);
    }

    @Override
    public Mono<Tenant> findBySlug(Slug slug) {
        return databaseClient.sql("SELECT * FROM public.tenants WHERE slug = :slug")
            .bind("slug", slug.value())
            .fetch()
            .one()
            .map(this::toTenant);
    }

    @Override
    public Mono<Boolean> existsBySlug(Slug slug) {
        return databaseClient.sql("SELECT COUNT(*) as cnt FROM public.tenants WHERE slug = :slug")
            .bind("slug", slug.value())
            .fetch()
            .one()
            .map(row -> ((Number) row.get("cnt")).longValue() > 0);
    }

    @SuppressWarnings("unchecked")
    private Tenant toTenant(java.util.Map<String, Object> row) {
        return new Tenant(
            ((Number) row.get("id")).longValue(),
            (String) row.get("nombre"),
            new Slug((String) row.get("slug")),
            (String) row.get("pais"),
            (String) row.get("idioma"),
            (String) row.get("moneda"),
            (String) row.get("zona_horaria"),
            (String) row.get("logo_url"),
            Tenant.TenantStatus.valueOf((String) row.get("status")),
            row.get("storage_used_bytes") != null ? ((Number) row.get("storage_used_bytes")).longValue() : 0L,
            row.get("storage_quota_bytes") != null ? ((Number) row.get("storage_quota_bytes")).longValue() : 5_368_709_120L
        );
    }
}

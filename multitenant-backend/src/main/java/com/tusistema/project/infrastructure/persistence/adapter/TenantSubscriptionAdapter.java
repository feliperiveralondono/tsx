package com.tusistema.project.infrastructure.persistence.adapter;

import com.tusistema.project.application.port.out.TenantSubscriptionPort;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Mono;

/**
 * Adaptador que implementa {@link TenantSubscriptionPort}.
 * Verifica si el tenant tiene el módulo de proyectos activo consultando
 * la tabla {@code public.tenant_modules}.
 */
@Component
public class TenantSubscriptionAdapter implements TenantSubscriptionPort {

    private final DatabaseClient databaseClient;

    public TenantSubscriptionAdapter(DatabaseClient databaseClient) {
        this.databaseClient = databaseClient;
    }

    @Override
    public Mono<Boolean> isProjectModuleEnabled(String tenantId) {
        // Usamos flatMap porque la consulta es asíncrona.
        // defaultIfEmpty(true) permite que módulo esté habilitado por defecto
        // si no hay registro en tenant_modules (migración pendiente).
        return databaseClient.sql(
                "SELECT enabled FROM public.tenant_modules WHERE tenant_id = :tenantId AND module = 'projects'"
            )
            .bind("tenantId", tenantId)
            .fetch()
            .one()
            .map(row -> (Boolean) row.get("enabled"))
            .defaultIfEmpty(true);
    }
}

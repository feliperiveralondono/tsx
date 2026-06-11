package com.tusistema.controller;

import com.tusistema.model.ProvisioningStatus;
import com.tusistema.model.TenantRecord;
import com.tusistema.model.TenantRegistrationRequest;
import com.tusistema.service.TenantProvisioningService;
import com.tusistema.repository.TenantRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/admin/tenants")
public class SuperAdminController {

    private final TenantProvisioningService provisioningService;
    private final TenantRepository tenantRepository;
    private final DatabaseClient databaseClient;

    public SuperAdminController(TenantProvisioningService provisioningService, TenantRepository tenantRepository,
                                DatabaseClient databaseClient) {
        this.provisioningService = provisioningService;
        this.tenantRepository = tenantRepository;
        this.databaseClient = databaseClient;
    }

    @GetMapping
    public Flux<TenantRecord> listTenants() {
        return tenantRepository.findAll();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<TenantRecord> provisionTenant(@Valid @RequestBody TenantRegistrationRequest request) {
        return provisioningService.provision(request);
    }

    @GetMapping(value = "/provision/stream/{slug}", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<ProvisioningStatus> streamProvisioning(@PathVariable String slug) {
        return provisioningService.stream(slug);
    }

    @GetMapping("/modules/projects")
    public Flux<Map<String, Object>> listProjectModules() {
        return databaseClient.sql(
            "SELECT tm.tenant_id, tm.enabled FROM public.tenant_modules tm WHERE tm.module = 'projects'"
        )
        .fetch()
        .all()
        .map(row -> Map.of(
            "tenantId", row.get("tenant_id"),
            "enabled", row.get("enabled")
        ));
    }

    @PatchMapping("/{id}/modules/projects")
    public Mono<Map<String, Object>> toggleProjectModule(@PathVariable Long id, @RequestBody Map<String, Boolean> body) {
        Boolean enabled = body.getOrDefault("enabled", false);
        return tenantRepository.findById(id)
            .switchIfEmpty(Mono.error(new RuntimeException("Tenant not found: " + id)))
            .flatMap(tenant -> databaseClient.sql(
                "INSERT INTO public.tenant_modules (tenant_id, module, enabled, updated_at) " +
                "VALUES (:tid, 'projects', :enabled, CURRENT_TIMESTAMP) " +
                "ON CONFLICT (tenant_id, module) DO UPDATE SET enabled = :enabled, updated_at = CURRENT_TIMESTAMP"
            )
            .bind("tid", tenant.slug())
            .bind("enabled", enabled)
            .fetch()
            .rowsUpdated()
            .thenReturn(Map.of(
                "slug", tenant.slug(),
                "module", "projects",
                "enabled", enabled
            )));
    }
}

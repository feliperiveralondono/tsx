package com.tusistema.tenant.controller;

import com.tusistema.tenant.domain.CreateTenantCommand;
import com.tusistema.tenant.domain.CreateTenantUseCase;
import com.tusistema.tenant.domain.Slug;
import com.tusistema.tenant.domain.Tenant;
import com.tusistema.tenant.domain.TenantRepository;
import com.tusistema.tenant.infrastructure.LogoStorageService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.codec.multipart.FilePart;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.r2dbc.core.DatabaseClient;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.Map;

@RestController
@RequestMapping("/api/tenants")
public class TenantController {

    private static final Logger log = LoggerFactory.getLogger(TenantController.class);

    private final CreateTenantUseCase createTenantUseCase;
    private final LogoStorageService logoStorageService;
    private final TenantRepository tenantRepository;
    private final DatabaseClient databaseClient;

    public TenantController(
            CreateTenantUseCase createTenantUseCase,
            LogoStorageService logoStorageService,
            TenantRepository tenantRepository,
            DatabaseClient databaseClient
    ) {
        this.createTenantUseCase = createTenantUseCase;
        this.logoStorageService = logoStorageService;
        this.tenantRepository = tenantRepository;
        this.databaseClient = databaseClient;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<Tenant> createTenant(@RequestBody CreateTenantCommand command) {
        return createTenantUseCase.execute(command);
    }

    @GetMapping("/{slug}/config")
    public Mono<Tenant> getTenantConfig(@PathVariable String slug) {
        return tenantRepository.findBySlug(new com.tusistema.tenant.domain.Slug(slug));
    }

    @GetMapping("/my-modules")
    public Flux<Map<String, Object>> getMyModules(@RequestHeader("X-Tenant-ID") String tenantId) {
        return databaseClient.sql(
            "SELECT tm.module, tm.enabled FROM public.tenant_modules tm WHERE tm.tenant_id = :tenantId"
        )
        .bind("tenantId", tenantId)
        .fetch()
        .all()
        .map(row -> Map.of(
            "module", row.get("module"),
            "enabled", row.get("enabled")
        ));
    }

    @PostMapping(value = "/{slug}/logo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Mono<ResponseEntity<Tenant>> uploadLogo(
            @PathVariable String slug,
            @RequestPart("file") Mono<FilePart> filePartMono
    ) {
        Slug tenantSlug;
        try {
            tenantSlug = new Slug(slug);
        } catch (IllegalArgumentException e) {
            log.error("Invalid slug for logo upload: {}", slug, e);
            return Mono.just(ResponseEntity.badRequest().build());
        }

        return filePartMono.flatMap(filePart -> {
            MediaType contentType = filePart.headers().getContentType();
            if (contentType == null) {
                log.error("Missing content type for file upload, slug={}", slug);
                return Mono.just(ResponseEntity.badRequest().<Tenant>build());
            }
            return logoStorageService.store(slug, contentType, filePart.content())
                    .flatMap(logoUrl -> tenantRepository.findBySlug(tenantSlug)
                            .switchIfEmpty(Mono.error(new RuntimeException("Tenant not found: " + slug)))
                            .flatMap(tenant -> {
                                Tenant updated = new Tenant(
                                        tenant.id(), tenant.nombre(), tenant.slug(),
                                        tenant.pais(), tenant.idioma(), tenant.moneda(),
                                        tenant.zonaHoraria(), logoUrl, tenant.status(),
                                        tenant.storageUsedBytes(), tenant.storageQuotaBytes()
                                );
                                return tenantRepository.save(updated)
                                        .map(saved -> ResponseEntity.ok(saved));
                            })
                    );
        })
        .onErrorResume(e -> {
            log.error("Error uploading logo for slug={}: {}", slug, e.getMessage(), e);
            return Mono.just(ResponseEntity.<Tenant>internalServerError().build());
        });
    }
}

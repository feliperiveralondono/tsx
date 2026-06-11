package com.tusistema.controller;

import com.tusistema.config.DocumentTypeConfig;
import com.tusistema.model.ProvisioningStatus;
import com.tusistema.model.TenantDTO;
import com.tusistema.model.TenantRecord;
import com.tusistema.model.TenantUpdateDTO;
import com.tusistema.model.UserRecord;
import com.tusistema.service.DatabaseStatsService;
import com.tusistema.service.ProvisioningService;
import com.tusistema.service.LegacyTenantService;
import com.tusistema.user.AdminResetPasswordRequest;
import com.tusistema.user.InviteRequest;
import com.tusistema.user.PasswordResetService;
import com.tusistema.user.UserInviteService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/admin/tenants")
public class AdminTenantController {

    private final LegacyTenantService tenantService;
    private final ProvisioningService provisioningService;
    private final UserInviteService userInviteService;
    private final DatabaseStatsService databaseStatsService;
    private final PasswordResetService passwordResetService;

    public AdminTenantController(LegacyTenantService tenantService, ProvisioningService provisioningService,
                                 UserInviteService userInviteService,
                                 DatabaseStatsService databaseStatsService,
                                 PasswordResetService passwordResetService) {
        this.tenantService = tenantService;
        this.provisioningService = provisioningService;
        this.userInviteService = userInviteService;
        this.databaseStatsService = databaseStatsService;
        this.passwordResetService = passwordResetService;
    }

    @GetMapping
    public Flux<TenantRecord> listTenants() {
        return tenantService.getAllTenants();
    }

    @GetMapping("/{id}")
    public Mono<TenantRecord> getTenant(@PathVariable Long id) {
        return tenantService.getTenant(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<TenantRecord> createTenant(@Valid @RequestBody TenantDTO dto) {
        return tenantService.createTenant(dto)
            .doOnSuccess(record -> provisioningService.provision(dto));
    }

    @PatchMapping("/{id}")
    public Mono<TenantRecord> updateTenant(@PathVariable Long id, @RequestBody TenantUpdateDTO dto) {
        return tenantService.updateTenant(id, dto);
    }

    @GetMapping(value = "/provision/stream/{id}", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<ProvisioningStatus> streamProvisioning(@PathVariable String id) {
        return provisioningService.stream(id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> deleteTenant(@PathVariable Long id) {
        return tenantService.deleteTenant(id);
    }

    @GetMapping("/health-check")
    public Mono<HealthCheckResult> healthCheck(@RequestParam String url) {
        return WebClient.create()
            .get()
            .uri(url)
            .retrieve()
            .bodyToMono(String.class)
            .map(body -> new HealthCheckResult(true, "OK"))
            .onErrorResume(e -> Mono.just(new HealthCheckResult(false, e.getMessage())));
    }

    @GetMapping("/document-types")
    public Mono<Map<String, List<DocumentTypeConfig.DocumentTypeInfo>>> getDocumentTypes(
            @RequestParam(required = false) String country) {
        if (country != null && !country.isBlank()) {
            return Mono.just(Map.of(country.toUpperCase(), DocumentTypeConfig.forCountry(country)));
        }
        return Mono.just(DocumentTypeConfig.all());
    }

    @GetMapping("/db-stats")
    public Mono<Map<String, Object>> getDatabaseStats() {
        return databaseStatsService.getStats();
    }

    @GetMapping("/db-sizes")
    public Mono<List<DatabaseStatsService.TenantDbSize>> getPerTenantDbSizes() {
        return databaseStatsService.getPerTenantSizes();
    }

    @GetMapping("/countries")
    public Mono<List<CountryInfo>> getCountries() {
        return Mono.just(com.tusistema.tenant.domain.CountryLocaleMapper.all().entrySet().stream()
            .map(e -> new CountryInfo(e.getKey(), e.getValue().nombre(),
                e.getValue().moneda(), e.getValue().zonaHoraria(), e.getValue().idioma()))
            .toList());
    }

    @GetMapping("/{slug}/users")
    public Flux<UserRecord> listUsers(@PathVariable String slug) {
        return tenantService.findBySlug(slug)
            .flatMapMany(record -> userInviteService.listUsers(record.schema()));
    }

    @PostMapping("/{slug}/users/invite")
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<UserInviteService.InviteResult> inviteUser(
            @PathVariable String slug,
            @Valid @RequestBody InviteRequest request) {
        return tenantService.findBySlug(slug)
            .flatMap(record -> userInviteService.inviteToTenant(request, record.schema(), record.tenantId()));
    }

    @PatchMapping("/{slug}/users/{userId}")
    @ResponseStatus(HttpStatus.OK)
    public Mono<Void> updateUser(@PathVariable String slug, @PathVariable long userId,
                                  @RequestBody Map<String, String> body) {
        return tenantService.findBySlug(slug)
            .flatMap(record -> userInviteService.updateUser(
                record.schema(), userId,
                body.getOrDefault("username", ""),
                body.getOrDefault("email", ""),
                body.getOrDefault("roles", "USER")
            ));
    }

    @DeleteMapping("/{slug}/users/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> deleteUser(@PathVariable String slug, @PathVariable long userId) {
        return tenantService.findBySlug(slug)
            .flatMap(record -> userInviteService.deleteUser(record.schema(), userId));
    }

    @PostMapping("/{slug}/users/{userId}/reset-password")
    @ResponseStatus(HttpStatus.OK)
    public Mono<Void> adminResetPassword(@PathVariable String slug, @PathVariable long userId) {
        return tenantService.findBySlug(slug)
            .flatMap(record -> passwordResetService.adminResetPassword(record.schema(), userId, record.slug() != null ? record.slug() : record.tenantId()));
    }

    @PostMapping("/{slug}/users/{userId}/force-reset-password")
    @ResponseStatus(HttpStatus.OK)
    public Mono<Void> adminForceResetPassword(@PathVariable String slug, @PathVariable long userId,
                                               @Valid @RequestBody AdminResetPasswordRequest request) {
        return tenantService.findBySlug(slug)
            .flatMap(record -> passwordResetService.adminForceResetPassword(record.schema(), userId, request.password()));
    }

    record HealthCheckResult(boolean ok, String message) {}
    record CountryInfo(String code, String name, String currency, String timezone, String language) {}
}

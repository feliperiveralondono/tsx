package com.tusistema.email;

import com.tusistema.config.TenantContext;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/v1/whatsapp/settings")
public class WhatsAppSettingsController {

    private final WhatsAppSettingsRepository repository;

    public WhatsAppSettingsController(WhatsAppSettingsRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public Mono<WhatsAppSettings> get() {
        return TenantContext.getTenantId()
                .flatMap(repository::findByTenantId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<WhatsAppSettings> create(@Valid @RequestBody WhatsAppSettings settings) {
        return TenantContext.getTenantId()
                .flatMap(tenantId -> {
                    WhatsAppSettings s = new WhatsAppSettings(null, tenantId,
                            settings.phoneNumberId(), settings.apiToken(),
                            settings.verifyToken(), settings.businessAccountId(), settings.active());
                    return repository.save(s);
                });
    }

    @PutMapping
    public Mono<WhatsAppSettings> update(@Valid @RequestBody WhatsAppSettings settings) {
        return TenantContext.getTenantId()
                .flatMap(tenantId -> repository.findByTenantId(tenantId)
                        .flatMap(existing -> repository.save(new WhatsAppSettings(
                                existing.id(), tenantId,
                                settings.phoneNumberId(), settings.apiToken(),
                                settings.verifyToken(), settings.businessAccountId(), settings.active()))));
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> delete() {
        return TenantContext.getTenantId()
                .flatMap(tenantId -> repository.findByTenantId(tenantId)
                        .flatMap(s -> repository.deleteById(s.id())));
    }
}

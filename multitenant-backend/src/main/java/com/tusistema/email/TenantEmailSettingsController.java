package com.tusistema.email;

import com.tusistema.config.TenantContext;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Mono;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/email-settings")
public class TenantEmailSettingsController {

    private final EmailSettingsRepository repository;
    private final EmailService emailService;

    public TenantEmailSettingsController(EmailSettingsRepository repository, EmailService emailService) {
        this.repository = repository;
        this.emailService = emailService;
    }

    @GetMapping
    public Mono<EmailSettings> get() {
        return TenantContext.getTenantId()
                .flatMap(repository::findByTenantId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<EmailSettings> create(@Valid @RequestBody EmailSettings settings) {
        return TenantContext.getTenantId()
                .flatMap(tenantId -> {
                    EmailSettings tenantSettings = new EmailSettings(
                            null, tenantId, settings.provider(), settings.smtpHost(),
                            settings.smtpPort(), settings.smtpUsername(), settings.smtpPassword(),
                            settings.fromEmail(), settings.fromName(), settings.active(),
                            settings.properties());
                    return repository.save(tenantSettings);
                });
    }

    @PutMapping
    public Mono<EmailSettings> update(@Valid @RequestBody EmailSettings settings) {
        return TenantContext.getTenantId()
                .flatMap(tenantId -> repository.findByTenantId(tenantId)
                        .flatMap(existing -> repository.save(new EmailSettings(
                                existing.id(), tenantId, settings.provider(), settings.smtpHost(),
                                settings.smtpPort(), settings.smtpUsername(), settings.smtpPassword(),
                                settings.fromEmail(), settings.fromName(), settings.active(),
                                settings.properties()))));
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> delete() {
        return TenantContext.getTenantId()
                .flatMap(tenantId -> repository.findByTenantId(tenantId)
                        .flatMap(settings -> repository.deleteById(settings.id())));
    }

    @PostMapping("/test")
    public Mono<Void> test(@Valid @RequestBody TestEmailRequest request) {
        return TenantContext.getTenantId()
                .flatMap(tenantId -> {
                    EmailSettings settings = new EmailSettings(null, tenantId, request.provider(),
                            request.smtpHost(), request.smtpPort(), request.smtpUsername(),
                            request.smtpPassword(), request.fromEmail(), request.fromName(), false, null);
                    return emailService.testSettings(settings, request.to());
                });
    }

    @GetMapping("/providers")
    public Mono<Map<String, EmailService.ProviderInfo>> getProviders() {
        return emailService.getProviders();
    }

    public record TestEmailRequest(
        @NotBlank String provider,
        @NotBlank String smtpHost,
        int smtpPort,
        String smtpUsername,
        String smtpPassword,
        @NotBlank @Email String fromEmail,
        String fromName,
        @NotBlank @Email String to
    ) {}
}

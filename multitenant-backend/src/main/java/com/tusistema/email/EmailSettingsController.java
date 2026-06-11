package com.tusistema.email;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.Map;

@RestController
@RequestMapping("/admin/email-settings")
public class EmailSettingsController {

    private final EmailSettingsRepository repository;
    private final EmailService emailService;

    public EmailSettingsController(EmailSettingsRepository repository, EmailService emailService) {
        this.repository = repository;
        this.emailService = emailService;
    }

    @GetMapping
    public Flux<EmailSettings> list() {
        return repository.findAll();
    }

    @GetMapping("/active")
    public Mono<EmailSettings> getActive() {
        return repository.findByActiveTrue();
    }

    @GetMapping("/{id}")
    public Mono<EmailSettings> get(@PathVariable Long id) {
        return repository.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<EmailSettings> create(@Valid @RequestBody EmailSettings settings) {
        return repository.findByActiveTrue()
            .flatMap(existing -> repository.save(new EmailSettings(
                existing.id(), existing.tenantId(), existing.provider(),
                existing.smtpHost(), existing.smtpPort(), existing.smtpUsername(),
                existing.smtpPassword(), existing.fromEmail(), existing.fromName(),
                false, existing.properties()
            )))
            .then(repository.save(settings));
    }

    @PutMapping("/{id}")
    public Mono<EmailSettings> update(@PathVariable Long id, @Valid @RequestBody EmailSettings settings) {
        return repository.save(new EmailSettings(id, null, settings.provider(), settings.smtpHost(),
            settings.smtpPort(), settings.smtpUsername(), settings.smtpPassword(),
            settings.fromEmail(), settings.fromName(), settings.active(), settings.properties()));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> delete(@PathVariable Long id) {
        return repository.deleteById(id);
    }

    @PostMapping("/test")
    public Mono<Void> test(@Valid @RequestBody TestEmailRequest request) {
        EmailSettings settings = new EmailSettings(null, null, request.provider(), request.smtpHost(),
            request.smtpPort(), request.smtpUsername(), request.smtpPassword(),
            request.fromEmail(), request.fromName(), false, null);
        return emailService.testSettings(settings, request.to());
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

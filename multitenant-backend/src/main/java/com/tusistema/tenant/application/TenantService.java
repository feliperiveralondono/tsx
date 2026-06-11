package com.tusistema.tenant.application;

import com.tusistema.tenant.domain.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

@Service
public class TenantService implements CreateTenantUseCase {

    private static final Logger log = LoggerFactory.getLogger(TenantService.class);

    private final TenantRepository tenantRepository;
    private final SchemaProvisionerPort schemaProvisioner;

    public TenantService(TenantRepository tenantRepository, SchemaProvisionerPort schemaProvisioner) {
        this.tenantRepository = tenantRepository;
        this.schemaProvisioner = schemaProvisioner;
    }

    @Override
    public Mono<Tenant> execute(CreateTenantCommand command) {
        Slug slug;
        try {
            slug = new Slug(command.slug());
        } catch (IllegalArgumentException e) {
            return Mono.error(e);
        }

        return tenantRepository.existsBySlug(slug)
            .flatMap(exists -> {
                if (exists) {
                    return Mono.error(new IllegalArgumentException("Slug already in use: " + slug.value()));
                }
                return doCreate(command, slug);
            });
    }

    private Mono<Tenant> doCreate(CreateTenantCommand command, Slug slug) {
        CountryLocaleMapper.CountryInfo info = resolveCountryInfo(command);

        Tenant tenant = new Tenant(
            null, command.nombre(), slug, command.pais(),
            info.idioma(), info.moneda(), info.zonaHoraria(),
            null, Tenant.TenantStatus.CREATING,
            0L, 5_368_709_120L
        );

        return tenantRepository.save(tenant)
            .flatMap(saved -> schemaProvisioner.provision(saved)
                .then(tenantRepository.save(
                    new Tenant(saved.id(), saved.nombre(), saved.slug(),
                            saved.pais(), saved.idioma(), saved.moneda(),
                            saved.zonaHoraria(), saved.logoUrl(), Tenant.TenantStatus.ACTIVE,
                            0L, 5_368_709_120L)
                ))
            )
            .onErrorResume(e -> tenantRepository.save(
                new Tenant(tenant.id(), tenant.nombre(), slug,
                        tenant.pais(), tenant.idioma(), tenant.moneda(),
                        tenant.zonaHoraria(), null, Tenant.TenantStatus.FAILED,
                        0L, 5_368_709_120L)
            ).then(Mono.error(e)));
    }

    private CountryLocaleMapper.CountryInfo resolveCountryInfo(CreateTenantCommand cmd) {
        CountryLocaleMapper.CountryInfo info = CountryLocaleMapper.get(cmd.pais());
        if (info == null) {
            log.warn("Unknown country code '{}', using raw values", cmd.pais());
            return new CountryLocaleMapper.CountryInfo(
                cmd.pais(),
                cmd.zonaHoraria() != null ? cmd.zonaHoraria() : "America/Mexico_City",
                cmd.moneda() != null ? cmd.moneda() : "MXN",
                cmd.idioma() != null ? cmd.idioma() : "ES",
                java.util.Locale.forLanguageTag("es-MX")
            );
        }
        return new CountryLocaleMapper.CountryInfo(
            info.nombre(),
            cmd.zonaHoraria() != null ? cmd.zonaHoraria() : info.zonaHoraria(),
            cmd.moneda() != null ? cmd.moneda() : info.moneda(),
            cmd.idioma() != null ? cmd.idioma() : info.idioma(),
            info.locale()
        );
    }
}

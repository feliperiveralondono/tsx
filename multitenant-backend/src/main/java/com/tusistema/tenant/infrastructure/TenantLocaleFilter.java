package com.tusistema.tenant.infrastructure;

import com.tusistema.config.TenantContext;
import com.tusistema.tenant.domain.CountryLocaleMapper;
import org.springframework.core.annotation.Order;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Mono;

import java.util.Locale;

@Component
@Order(-50)
public class TenantLocaleFilter implements WebFilter {

    static final String LOCALE_ATTR = "tenantLocale";
    static final String TIMEZONE_ATTR = "tenantTimezone";

    private final DatabaseClient databaseClient;

    public TenantLocaleFilter(DatabaseClient databaseClient) {
        this.databaseClient = databaseClient;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        return TenantContext.getTenantId()
            .flatMap(tenantId -> resolveTenantLocale(tenantId))
            .defaultIfEmpty(new LocaleInfo(Locale.getDefault(), "America/Mexico_City"))
            .flatMap(info -> {
                exchange.getAttributes().put(LOCALE_ATTR, info.locale());
                exchange.getAttributes().put(TIMEZONE_ATTR, info.timezone());
                return chain.filter(exchange);
            });
    }

    private Mono<LocaleInfo> resolveTenantLocale(String tenantId) {
        return databaseClient.sql("SELECT pais, idioma, zona_horaria FROM public.tenants WHERE slug = :slug")
            .bind("slug", tenantId)
            .fetch()
            .one()
            .map(row -> {
                String pais = (String) row.get("pais");
                String idioma = (String) row.get("idioma");
                String zonaHoraria = (String) row.get("zona_horaria");

                CountryLocaleMapper.CountryInfo info = CountryLocaleMapper.get(pais);
                if (info != null) {
                    Locale locale = info.idioma().equals("PT")
                            ? Locale.of("pt", pais)
                            : Locale.of("es", pais);
                    String tz = zonaHoraria != null ? zonaHoraria : info.zonaHoraria();
                    return new LocaleInfo(locale, tz);
                }

                Locale fallbackLocale = idioma != null
                        ? Locale.forLanguageTag(idioma.replace("_", "-"))
                        : Locale.getDefault();
                String fallbackTz = zonaHoraria != null ? zonaHoraria : "America/Mexico_City";
                return new LocaleInfo(fallbackLocale, fallbackTz);
            });
    }

    private record LocaleInfo(Locale locale, String timezone) {}
}

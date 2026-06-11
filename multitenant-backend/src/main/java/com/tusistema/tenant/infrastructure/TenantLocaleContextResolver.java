package com.tusistema.tenant.infrastructure;

import org.springframework.context.i18n.LocaleContext;
import org.springframework.context.i18n.SimpleLocaleContext;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.i18n.LocaleContextResolver;

import java.util.Locale;

@Component
public class TenantLocaleContextResolver implements LocaleContextResolver {

    @Override
    public LocaleContext resolveLocaleContext(ServerWebExchange exchange) {
        Locale locale = exchange.getAttribute(TenantLocaleFilter.LOCALE_ATTR);
        if (locale != null) {
            return new SimpleLocaleContext(locale);
        }
        return new SimpleLocaleContext(Locale.getDefault());
    }

    @Override
    public void setLocaleContext(ServerWebExchange exchange, LocaleContext localeContext) {
        exchange.getAttributes().put(TenantLocaleFilter.LOCALE_ATTR, localeContext.getLocale());
    }
}

package com.tusistema.tenant.domain;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

public final class CountryLocaleMapper {

    private static final Map<String, CountryInfo> COUNTRIES;

    static {
        Map<String, CountryInfo> map = new LinkedHashMap<>();

        // Mexico & Central America
        map.put("MX", new CountryInfo("México", "America/Mexico_City", "MXN", "ES", Locale.of("es", "MX")));
        map.put("GT", new CountryInfo("Guatemala", "America/Guatemala", "GTQ", "ES", Locale.of("es", "GT")));
        map.put("BZ", new CountryInfo("Belice", "America/Belize", "BZD", "EN", Locale.of("en", "BZ")));
        map.put("SV", new CountryInfo("El Salvador", "America/El_Salvador", "USD", "ES", Locale.of("es", "SV")));
        map.put("HN", new CountryInfo("Honduras", "America/Tegucigalpa", "HNL", "ES", Locale.of("es", "HN")));
        map.put("NI", new CountryInfo("Nicaragua", "America/Managua", "NIO", "ES", Locale.of("es", "NI")));
        map.put("CR", new CountryInfo("Costa Rica", "America/Costa_Rica", "CRC", "ES", Locale.of("es", "CR")));
        map.put("PA", new CountryInfo("Panamá", "America/Panama", "USD", "ES", Locale.of("es", "PA")));

        // South America
        map.put("CO", new CountryInfo("Colombia", "America/Bogota", "COP", "ES", Locale.of("es", "CO")));
        map.put("VE", new CountryInfo("Venezuela", "America/Caracas", "VES", "ES", Locale.of("es", "VE")));
        map.put("EC", new CountryInfo("Ecuador", "America/Guayaquil", "USD", "ES", Locale.of("es", "EC")));
        map.put("PE", new CountryInfo("Perú", "America/Lima", "PEN", "ES", Locale.of("es", "PE")));
        map.put("BO", new CountryInfo("Bolivia", "America/La_Paz", "BOB", "ES", Locale.of("es", "BO")));
        map.put("BR", new CountryInfo("Brasil", "America/Sao_Paulo", "BRL", "PT", Locale.of("pt", "BR")));
        map.put("PY", new CountryInfo("Paraguay", "America/Asuncion", "PYG", "ES", Locale.of("es", "PY")));
        map.put("CL", new CountryInfo("Chile", "America/Santiago", "CLP", "ES", Locale.of("es", "CL")));
        map.put("AR", new CountryInfo("Argentina", "America/Argentina/Buenos_Aires", "ARS", "ES", Locale.of("es", "AR")));
        map.put("UY", new CountryInfo("Uruguay", "America/Montevideo", "UYU", "ES", Locale.of("es", "UY")));
        map.put("GY", new CountryInfo("Guyana", "America/Guyana", "GYD", "EN", Locale.of("en", "GY")));
        map.put("SR", new CountryInfo("Surinam", "America/Paramaribo", "SRD", "NL", Locale.of("nl", "SR")));

        // Caribbean
        map.put("DO", new CountryInfo("República Dominicana", "America/Santo_Domingo", "DOP", "ES", Locale.of("es", "DO")));
        map.put("CU", new CountryInfo("Cuba", "America/Havana", "CUP", "ES", Locale.of("es", "CU")));
        map.put("HT", new CountryInfo("Haití", "America/Port-au-Prince", "HTG", "FR", Locale.of("fr", "HT")));
        map.put("JM", new CountryInfo("Jamaica", "America/Jamaica", "JMD", "EN", Locale.of("en", "JM")));
        map.put("TT", new CountryInfo("Trinidad y Tobago", "America/Port_of_Spain", "TTD", "EN", Locale.of("en", "TT")));
        map.put("BS", new CountryInfo("Bahamas", "America/Nassau", "BSD", "EN", Locale.of("en", "BS")));
        map.put("BB", new CountryInfo("Barbados", "America/Barbados", "BBD", "EN", Locale.of("en", "BB")));
        map.put("PR", new CountryInfo("Puerto Rico", "America/Puerto_Rico", "USD", "ES", Locale.of("es", "PR")));

        COUNTRIES = Collections.unmodifiableMap(map);
    }

    public static CountryInfo get(String countryCode) {
        return COUNTRIES.get(countryCode.toUpperCase());
    }

    public static boolean exists(String countryCode) {
        return COUNTRIES.containsKey(countryCode.toUpperCase());
    }

    public static Map<String, CountryInfo> all() {
        return COUNTRIES;
    }

    public record CountryInfo(
        String nombre,
        String zonaHoraria,
        String moneda,
        String idioma,
        Locale locale
    ) {}
}

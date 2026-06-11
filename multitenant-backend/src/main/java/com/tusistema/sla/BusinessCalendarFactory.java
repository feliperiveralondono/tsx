package com.tusistema.sla;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.List;
import java.util.Set;

public final class BusinessCalendarFactory {

    private BusinessCalendarFactory() {}

    private static final Set<DayOfWeek> DEFAULT_WORKING_DAYS = Set.of(
            DayOfWeek.MONDAY, DayOfWeek.TUESDAY, DayOfWeek.WEDNESDAY,
            DayOfWeek.THURSDAY, DayOfWeek.FRIDAY
    );

    private static final List<BusinessCalendar.WorkingHours> DEFAULT_HOURS = List.of(
            new BusinessCalendar.WorkingHours(DayOfWeek.MONDAY, LocalTime.of(8, 0), LocalTime.of(18, 0)),
            new BusinessCalendar.WorkingHours(DayOfWeek.TUESDAY, LocalTime.of(8, 0), LocalTime.of(18, 0)),
            new BusinessCalendar.WorkingHours(DayOfWeek.WEDNESDAY, LocalTime.of(8, 0), LocalTime.of(18, 0)),
            new BusinessCalendar.WorkingHours(DayOfWeek.THURSDAY, LocalTime.of(8, 0), LocalTime.of(18, 0)),
            new BusinessCalendar.WorkingHours(DayOfWeek.FRIDAY, LocalTime.of(8, 0), LocalTime.of(18, 0))
    );

    // LATAM lunch hour (1pm-2pm) common variant
    private static final List<BusinessCalendar.WorkingHours> LUNCH_HOURS = List.of(
            new BusinessCalendar.WorkingHours(DayOfWeek.MONDAY, LocalTime.of(8, 0), LocalTime.of(13, 0)),
            new BusinessCalendar.WorkingHours(DayOfWeek.MONDAY, LocalTime.of(14, 0), LocalTime.of(18, 0)),
            new BusinessCalendar.WorkingHours(DayOfWeek.TUESDAY, LocalTime.of(8, 0), LocalTime.of(13, 0)),
            new BusinessCalendar.WorkingHours(DayOfWeek.TUESDAY, LocalTime.of(14, 0), LocalTime.of(18, 0)),
            new BusinessCalendar.WorkingHours(DayOfWeek.WEDNESDAY, LocalTime.of(8, 0), LocalTime.of(13, 0)),
            new BusinessCalendar.WorkingHours(DayOfWeek.WEDNESDAY, LocalTime.of(14, 0), LocalTime.of(18, 0)),
            new BusinessCalendar.WorkingHours(DayOfWeek.THURSDAY, LocalTime.of(8, 0), LocalTime.of(13, 0)),
            new BusinessCalendar.WorkingHours(DayOfWeek.THURSDAY, LocalTime.of(14, 0), LocalTime.of(18, 0)),
            new BusinessCalendar.WorkingHours(DayOfWeek.FRIDAY, LocalTime.of(8, 0), LocalTime.of(13, 0)),
            new BusinessCalendar.WorkingHours(DayOfWeek.FRIDAY, LocalTime.of(14, 0), LocalTime.of(18, 0))
    );

    private static java.time.LocalDate d(int month, int day) {
        return java.time.LocalDate.of(java.time.Year.now().getValue(), month, day);
    }

    private static final java.util.Map<String, List<BusinessCalendar.Holiday>> HOLIDAYS_BY_COUNTRY = java.util.Map.of(
        "MX", List.of(
            new BusinessCalendar.Holiday(d(1, 1), "Año Nuevo", "MX"),
            new BusinessCalendar.Holiday(d(2, 5), "Día de la Constitución", "MX"),
            new BusinessCalendar.Holiday(d(3, 21), "Natalicio de Benito Juárez", "MX"),
            new BusinessCalendar.Holiday(d(5, 1), "Día del Trabajo", "MX"),
            new BusinessCalendar.Holiday(d(9, 16), "Día de la Independencia", "MX"),
            new BusinessCalendar.Holiday(d(11, 20), "Día de la Revolución", "MX"),
            new BusinessCalendar.Holiday(d(12, 25), "Navidad", "MX")
        ),
        "CO", List.of(
            new BusinessCalendar.Holiday(d(1, 1), "Año Nuevo", "CO"),
            new BusinessCalendar.Holiday(d(5, 1), "Día del Trabajo", "CO"),
            new BusinessCalendar.Holiday(d(7, 20), "Día de la Independencia", "CO"),
            new BusinessCalendar.Holiday(d(8, 7), "Batalla de Boyacá", "CO"),
            new BusinessCalendar.Holiday(d(12, 8), "Día de la Inmaculada Concepción", "CO"),
            new BusinessCalendar.Holiday(d(12, 25), "Navidad", "CO")
        ),
        "AR", List.of(
            new BusinessCalendar.Holiday(d(1, 1), "Año Nuevo", "AR"),
            new BusinessCalendar.Holiday(d(5, 1), "Día del Trabajo", "AR"),
            new BusinessCalendar.Holiday(d(5, 25), "Revolución de Mayo", "AR"),
            new BusinessCalendar.Holiday(d(7, 9), "Día de la Independencia", "AR"),
            new BusinessCalendar.Holiday(d(12, 8), "Día de la Inmaculada Concepción", "AR"),
            new BusinessCalendar.Holiday(d(12, 25), "Navidad", "AR")
        ),
        "CL", List.of(
            new BusinessCalendar.Holiday(d(1, 1), "Año Nuevo", "CL"),
            new BusinessCalendar.Holiday(d(5, 1), "Día del Trabajo", "CL"),
            new BusinessCalendar.Holiday(d(9, 18), "Fiestas Patrias", "CL"),
            new BusinessCalendar.Holiday(d(9, 19), "Día de las Glorias del Ejército", "CL"),
            new BusinessCalendar.Holiday(d(12, 25), "Navidad", "CL")
        ),
        "PE", List.of(
            new BusinessCalendar.Holiday(d(1, 1), "Año Nuevo", "PE"),
            new BusinessCalendar.Holiday(d(5, 1), "Día del Trabajo", "PE"),
            new BusinessCalendar.Holiday(d(7, 28), "Día de la Independencia", "PE"),
            new BusinessCalendar.Holiday(d(7, 29), "Fiestas Patrias", "PE"),
            new BusinessCalendar.Holiday(d(12, 25), "Navidad", "PE")
        )
    );

    public static List<String> availableCountries() {
        return List.of("MX", "CO", "AR", "CL", "PE");
    }

    public static List<BusinessCalendar.Holiday> holidaysForCountry(String country) {
        return HOLIDAYS_BY_COUNTRY.getOrDefault(country, List.of());
    }

    public static BusinessCalendar defaultFor(String tenantId) {
        return new BusinessCalendar(
                tenantId, DEFAULT_WORKING_DAYS, DEFAULT_HOURS, List.of()
        );
    }

    public static BusinessCalendar forTenant(String tenantId, String zonaHoraria) {
        String country = zonaHoraria != null && zonaHoraria.contains("Mexico") ? "MX" : "CO";
        return new BusinessCalendar(
                tenantId, DEFAULT_WORKING_DAYS, DEFAULT_HOURS, holidaysForCountry(country)
        );
    }
}

package com.tusistema.sla;

import com.fasterxml.jackson.annotation.JsonFormat;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Set;

public record BusinessCalendar(
    String tenantId,
    Set<DayOfWeek> workingDays,
    List<WorkingHours> hours,
    List<Holiday> holidays
) {

    public record WorkingHours(
        DayOfWeek dayOfWeek,
        @JsonFormat(pattern = "HH:mm") LocalTime start,
        @JsonFormat(pattern = "HH:mm") LocalTime end
    ) {}

    public record Holiday(LocalDate date, String description, String country) {}

    public boolean isWorkingDay(LocalDate date) {
        if (!workingDays.contains(date.getDayOfWeek())) return false;
        return holidays.stream().noneMatch(h -> h.date().equals(date));
    }

    public WorkingHours hoursFor(DayOfWeek day) {
        return hours.stream()
                .filter(h -> h.dayOfWeek() == day)
                .findFirst()
                .orElse(null);
    }

    public long workingMinutesBetween(LocalTime start, LocalTime end, WorkingHours wh) {
        LocalTime effectiveStart = start.isBefore(wh.start()) ? wh.start() : start;
        LocalTime effectiveEnd = end.isAfter(wh.end()) ? wh.end() : end;
        if (effectiveStart.isAfter(effectiveEnd)) return 0;
        return java.time.Duration.between(effectiveStart, effectiveEnd).toMinutes();
    }
}

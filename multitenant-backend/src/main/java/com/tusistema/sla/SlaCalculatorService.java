package com.tusistema.sla;

import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.time.*;
import java.util.List;
import java.util.Set;

@Service
public class SlaCalculatorService {

    public Mono<ZonedDateTime> calculateDeadline(ZonedDateTime start, SlaPolicy policy, BusinessCalendar calendar) {
        return Mono.fromCallable(() -> doCalculate(start, policy.resolutionTimeMinutes(), calendar));
    }

    public Mono<SlaSnapshot> createSnapshot(long ticketId, SlaPolicy policy, BusinessCalendar calendar, String zonaHoraria) {
        ZoneId zone = zonaHoraria != null ? ZoneId.of(zonaHoraria) : ZoneId.of("America/Mexico_City");
        return calculateDeadline(ZonedDateTime.now(zone), policy, calendar)
                .map(deadline -> new SlaSnapshot(
                        null, ticketId, policy.id(), deadline,
                        ZonedDateTime.now(zone),
                        null, 0, SlaSnapshot.SlaStatus.IN_PROGRESS
                ));
    }

    public Mono<SlaSnapshot.SlaStatus> checkStatus(SlaSnapshot snapshot, ZonedDateTime now) {
        return Mono.fromCallable(() -> {
            if (snapshot.status() == SlaSnapshot.SlaStatus.MET
                    || snapshot.status() == SlaSnapshot.SlaStatus.BREACHED) {
                return snapshot.status();
            }
            return now.isAfter(snapshot.deadline())
                    ? SlaSnapshot.SlaStatus.BREACHED
                    : SlaSnapshot.SlaStatus.IN_PROGRESS;
        });
    }

    private ZonedDateTime doCalculate(ZonedDateTime start, int totalMinutes, BusinessCalendar calendar) {
        int remaining = totalMinutes;
        ZonedDateTime current = start;

        while (remaining > 0) {
            LocalDate date = current.toLocalDate();
            DayOfWeek dow = date.getDayOfWeek();

            if (!calendar.isWorkingDay(date)) {
                current = current.plusDays(1).with(LocalTime.MIN);
                continue;
            }

            BusinessCalendar.WorkingHours wh = calendar.hoursFor(dow);
            if (wh == null) {
                current = current.plusDays(1).with(LocalTime.MIN);
                continue;
            }

            LocalTime dayStart = current.toLocalTime().isBefore(wh.start())
                    ? wh.start() : current.toLocalTime();
            LocalTime dayEnd = wh.end();

            if (dayStart.isAfter(dayEnd) || dayStart.equals(dayEnd)) {
                current = current.plusDays(1).with(LocalTime.MIN);
                continue;
            }

            long availableToday = Duration.between(dayStart, dayEnd).toMinutes();
            if (availableToday <= 0) {
                current = current.plusDays(1).with(LocalTime.MIN);
                continue;
            }

            if (remaining <= availableToday) {
                return current.plusMinutes(remaining);
            }

            remaining -= (int) availableToday;
            current = current.plusDays(1).with(LocalTime.MIN);
        }

        return current;
    }
}

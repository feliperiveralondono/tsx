package com.tusistema.ticket.application;

import com.tusistema.sla.BusinessCalendar;
import com.tusistema.sla.SlaPolicy;
import com.tusistema.ticket.domain.SlaSnapshot;
import com.tusistema.ticket.domain.TicketPriority;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;

@Component
public class SlaCalculator {

    private static final Logger log = LoggerFactory.getLogger(SlaCalculator.class);

    public OffsetDateTime calculateDeadline(LocalDateTime now, int resolutionMinutes,
                                             BusinessCalendar calendar, ZoneId zone) {
        LocalDate currentDate = now.toLocalDate();
        LocalTime currentTime = now.toLocalTime();
        int remaining = resolutionMinutes;

        while (remaining > 0) {
            if (!calendar.isWorkingDay(currentDate)) {
                currentDate = currentDate.plusDays(1);
                currentTime = LocalTime.MIN;
                continue;
            }

            DayOfWeek dow = currentDate.getDayOfWeek();
            BusinessCalendar.WorkingHours wh = calendar.hoursFor(dow);
            if (wh == null) {
                currentDate = currentDate.plusDays(1);
                currentTime = LocalTime.MIN;
                continue;
            }

            LocalTime effectiveStart;
            if (currentDate.equals(now.toLocalDate())) {
                effectiveStart = currentTime.isBefore(wh.start()) ? wh.start() : currentTime;
            } else {
                effectiveStart = wh.start();
            }

            if (effectiveStart.isAfter(wh.end())) {
                currentDate = currentDate.plusDays(1);
                currentTime = LocalTime.MIN;
                continue;
            }

            long availableMinutes = java.time.Duration.between(effectiveStart, wh.end()).toMinutes();
            if (availableMinutes <= 0) {
                currentDate = currentDate.plusDays(1);
                currentTime = LocalTime.MIN;
                continue;
            }

            if (availableMinutes >= remaining) {
                LocalTime deadlineTime = effectiveStart.plusMinutes(remaining);
                LocalDateTime deadlineLocal = LocalDateTime.of(currentDate, deadlineTime);
                return deadlineLocal.atZone(zone).toOffsetDateTime();
            }

            remaining -= (int) availableMinutes;
            currentDate = currentDate.plusDays(1);
            currentTime = LocalTime.MIN;
        }

        LocalDateTime deadlineLocal = LocalDateTime.of(currentDate, currentTime);
        return deadlineLocal.atZone(zone).toOffsetDateTime();
    }

    public SlaSnapshot buildSnapshot(String tenantId, TicketPriority priority,
                                      List<SlaPolicy> policies, BusinessCalendar calendar,
                                      ZoneId zone) {
        SlaPolicy matched = policies.stream()
                .filter(p -> p.priority().equalsIgnoreCase(priority.name()))
                .findFirst()
                .orElseThrow(() -> new SlaPolicyNotFoundException(
                        "No SLA policy configured for priority: " + priority));

        OffsetDateTime now = OffsetDateTime.now(zone);
        OffsetDateTime deadline = calculateDeadline(
                now.toLocalDateTime(),
                matched.resolutionTimeMinutes(),
                calendar,
                zone
        );

        log.info("SLA calculated for {}: deadline={} (responseTime={}min, resolutionTime={}min)",
                tenantId, deadline, matched.responseTimeMinutes(), matched.resolutionTimeMinutes());

        return new SlaSnapshot(
                matched.priority(),
                matched.responseTimeMinutes(),
                matched.resolutionTimeMinutes(),
                deadline
        );
    }
}

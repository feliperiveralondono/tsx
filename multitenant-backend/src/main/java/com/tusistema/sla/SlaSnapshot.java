package com.tusistema.sla;

import java.time.ZonedDateTime;

public record SlaSnapshot(
    Long id,
    long ticketId,
    long slaPolicyId,
    ZonedDateTime deadline,
    ZonedDateTime startedAt,
    ZonedDateTime pausedAt,
    long totalPausedMinutes,
    SlaStatus status
) {

    public enum SlaStatus {
        IN_PROGRESS, MET, BREACHED
    }

    public SlaSnapshot pause(ZonedDateTime now) {
        return new SlaSnapshot(id, ticketId, slaPolicyId, deadline, startedAt, now, totalPausedMinutes, status);
    }

    public SlaSnapshot resume(ZonedDateTime now) {
        long paused = totalPausedMinutes + java.time.Duration.between(pausedAt, now).toMinutes();
        ZonedDateTime extended = deadline.plusMinutes(
                java.time.Duration.between(pausedAt, now).toMinutes());
        return new SlaSnapshot(id, ticketId, slaPolicyId, extended, startedAt, null, paused, status);
    }
}

package com.tusistema.ticket.domain;

import java.time.OffsetDateTime;

public record SlaSnapshot(
    String priority,
    int responseTimeMinutes,
    int resolutionTimeMinutes,
    OffsetDateTime deadline
) {}

package com.tusistema.analytics;

import java.util.List;

public record AnalyticsDTO(
    double mttrHours,
    double slaCompliancePercent,
    double csatAverage,
    int totalTickets,
    int openTickets,
    int resolvedTickets,
    List<BreachedTicket> breachedTickets
) {

    public record BreachedTicket(
        long id,
        String title,
        String priority,
        String assignedTo,
        String createdAt,
        String slaDeadline,
        double hoursExceeded
    ) {}
}

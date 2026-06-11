package com.tusistema.ticket.application;

import com.tusistema.config.TenantContext;
import com.tusistema.service.LegacyTenantService;
import com.tusistema.sla.BusinessCalendar;
import com.tusistema.sla.CalendarService;
import com.tusistema.sla.SlaPolicy;
import com.tusistema.sla.SlaPolicyService;
import com.tusistema.ticket.domain.Ticket;
import com.tusistema.ticket.domain.TicketPriority;
import com.tusistema.ticket.domain.TicketRepository;
import com.tusistema.user.NotificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.time.ZoneId;
import java.util.*;
import java.util.concurrent.ThreadLocalRandom;
import java.util.stream.Collectors;

@Service
public class CreateTicketService implements CreateTicketUseCase {

    private static final Logger log = LoggerFactory.getLogger(CreateTicketService.class);
    private final TicketRepository ticketRepository;
    private final SlaPolicyService slaPolicyService;
    private final CalendarService calendarService;
    private final SlaCalculator slaCalculator;
    private final DatabaseClient databaseClient;
    private final LegacyTenantService legacyTenantService;
    private final NotificationService notificationService;
    private final String baseUrl;

    public CreateTicketService(TicketRepository ticketRepository,
                                SlaPolicyService slaPolicyService,
                                CalendarService calendarService,
                                SlaCalculator slaCalculator,
                                DatabaseClient databaseClient,
                                LegacyTenantService legacyTenantService,
                                NotificationService notificationService,
                                @Value("${app.base-url}") String baseUrl) {
        this.ticketRepository = ticketRepository;
        this.slaPolicyService = slaPolicyService;
        this.calendarService = calendarService;
        this.slaCalculator = slaCalculator;
        this.databaseClient = databaseClient;
        this.legacyTenantService = legacyTenantService;
        this.notificationService = notificationService;
        this.baseUrl = baseUrl;
    }

    @Override
    public Mono<Ticket> execute(CreateTicketCommand command) {
        return TenantContext.getTenantId()
                .flatMap(tenantId -> {
                    TicketPriority priority;
                    try {
                        priority = TicketPriority.valueOf(command.priority().toUpperCase());
                    } catch (IllegalArgumentException e) {
                        return Mono.error(new InvalidPriorityException(
                                "Prioridad inválida: " + command.priority()));
                    }

                    String createdBy = command.createdBy() != null
                            ? command.createdBy() : tenantId;

                    Mono<List<SlaPolicy>> policies = slaPolicyService.getPolicies(tenantId);
                    Mono<BusinessCalendar> calendar = calendarService.getCalendar(tenantId);

                    return Mono.zip(policies, calendar)
                            .flatMap(tuple -> {
                                List<SlaPolicy> slaPolicies = tuple.getT1();
                                BusinessCalendar bizCal = tuple.getT2();
                                ZoneId zone = ZoneId.of("America/Mexico_City");

                                var sla = slaCalculator.buildSnapshot(
                                        tenantId, priority, slaPolicies, bizCal, zone);

                                return selectBestAgent(tenantId)
                                        .map(assignedTo -> Ticket.create(
                                                tenantId, command.title(), command.description(),
                                                priority, createdBy, command.source(), sla, assignedTo))
                                        .defaultIfEmpty(Ticket.create(
                                                tenantId, command.title(), command.description(),
                                                priority, createdBy, command.source(), sla));
                            })
                            .flatMap(ticketRepository::save)
                            .flatMap(t -> sendTicketNotifications(tenantId, t).thenReturn(t));
                })
                .doOnSuccess(t -> log.info("Ticket created: id={} title={} priority={} assignedTo={} deadline={} source={}",
                        t.id(), t.title(), t.priority(), t.assignedTo(), t.sla().deadline(), t.source()))
                .doOnError(e -> log.error("Failed to create ticket: {}", e.getMessage()));
    }

    private Mono<String> selectBestAgent(String tenantId) {
        return legacyTenantService.findBySlug(tenantId)
                .flatMap(record -> {
                    String schema = record.schema();
                    log.debug("selectBestAgent: schema={} tenantId={}", schema, tenantId);

                    Mono<List<String>> agentsMono = databaseClient.sql(
                            "SELECT username FROM \"" + schema + "\".users WHERE roles LIKE '%AGENTE%' AND enabled = true"
                        ).fetch().all()
                        .map(row -> (String) row.get("username"))
                        .collectList();

                    return agentsMono.flatMap(agents -> {
                        if (agents.isEmpty()) {
                            log.info("selectBestAgent: no active agents for tenant {}", tenantId);
                            return Mono.empty();
                        }
                        log.debug("selectBestAgent: active agents={}", agents);

                        return databaseClient.sql(
                                "SELECT assigned_to, COUNT(*) AS cnt FROM \"" + schema + "\".tickets WHERE assigned_to IS NOT NULL GROUP BY assigned_to"
                            ).fetch().all()
                            .collect(Collectors.toMap(
                                row -> (String) row.get("assigned_to"),
                                row -> ((Number) row.get("cnt")).longValue()
                            ))
                            .map(counts -> {
                                long min = agents.stream()
                                        .mapToLong(a -> counts.getOrDefault(a, 0L))
                                        .min().orElse(0);

                                List<String> candidates = agents.stream()
                                        .filter(a -> counts.getOrDefault(a, 0L) == min)
                                        .toList();

                                String selected = candidates.get(ThreadLocalRandom.current().nextInt(candidates.size()));
                                log.info("selectBestAgent: {} selected ({} tickets) candidates={}", selected, min, candidates);
                                return selected;
                            });
                    });
                })
                .doOnError(e -> log.error("selectBestAgent error for tenant {}: {}", tenantId, e.getMessage()))
                .onErrorResume(e -> {
                    log.warn("selectBestAgent: falling back to unassigned for tenant {}: {}", tenantId, e.getMessage());
                    return Mono.empty();
                });
    }

    private Mono<Void> sendTicketNotifications(String tenantId, Ticket ticket) {
        return legacyTenantService.findBySlug(tenantId)
            .flatMap(record -> {
                String schema = record.schema();
                String ticketIdStr = String.valueOf(ticket.id());

                Mono<String> agentNameMono;
                if (ticket.assignedTo() != null && !ticket.assignedTo().isBlank()) {
                    agentNameMono = databaseClient.sql(
                        "SELECT COALESCE(nombre, username) AS display_name FROM \"" + schema + "\".users WHERE username = :username"
                    )
                    .bind("username", ticket.assignedTo())
                    .fetch()
                    .one()
                    .map(row -> (String) row.get("display_name"))
                    .defaultIfEmpty(ticket.assignedTo().split("@")[0]);
                } else {
                    agentNameMono = Mono.just("—");
                }

                Mono<String> creatorNameMono = databaseClient.sql(
                    "SELECT COALESCE(nombre, username) AS display_name FROM \"" + schema + "\".users WHERE username = :username"
                )
                .bind("username", ticket.createdBy())
                .fetch()
                .one()
                .map(row -> (String) row.get("display_name"))
                .defaultIfEmpty(ticket.createdBy().split("@")[0]);

                return Mono.zip(creatorNameMono, agentNameMono)
                    .flatMap(tuple -> {
                        String creatorName = tuple.getT1();
                        String agentName = tuple.getT2();

                        Mono<Void> creatorNotif = notificationService.sendTicketCreatedEmail(
                            ticket.createdBy(), creatorName, tenantId,
                            ticket.title(), ticketIdStr, agentName, "Abierto"
                        ).onErrorResume(e -> {
                            log.warn("Failed to send creation notification: {}", e.getMessage());
                            return Mono.empty();
                        });

                        if (ticket.assignedTo() != null && !ticket.assignedTo().isBlank()) {
                            Mono<Void> agentNotif = notificationService.sendTicketAssignedEmail(
                                ticket.assignedTo(), agentName, tenantId,
                                ticket.title(), ticketIdStr, agentName
                            ).onErrorResume(e -> {
                                log.warn("Failed to send assignment notification: {}", e.getMessage());
                                return Mono.empty();
                            });
                            return Mono.when(creatorNotif, agentNotif);
                        }
                        return creatorNotif;
                    });
            })
            .onErrorResume(e -> {
                log.warn("Failed to send ticket notifications: {}", e.getMessage());
                return Mono.empty();
            });
    }
}

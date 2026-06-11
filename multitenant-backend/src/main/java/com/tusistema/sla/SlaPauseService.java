package com.tusistema.sla;

import com.tusistema.service.LegacyTenantService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.time.ZonedDateTime;

@Service
public class SlaPauseService {

    private static final Logger log = LoggerFactory.getLogger(SlaPauseService.class);

    private final SlaSnapshotRepository slaSnapshotRepository;
    private final LegacyTenantService legacyTenantService;
    private final DatabaseClient databaseClient;

    public SlaPauseService(SlaSnapshotRepository slaSnapshotRepository,
                           LegacyTenantService legacyTenantService,
                           DatabaseClient databaseClient) {
        this.slaSnapshotRepository = slaSnapshotRepository;
        this.legacyTenantService = legacyTenantService;
        this.databaseClient = databaseClient;
    }

    public Mono<Void> pauseSla(String tenantId, long ticketId) {
        return resolveSchema(tenantId)
                .flatMap(schema -> slaSnapshotRepository.findByTicketId(schema, ticketId)
                        .flatMap(snapshot -> {
                            if (snapshot.pausedAt() != null) {
                                log.warn("SLA already paused for ticket {}", ticketId);
                                return Mono.<Void>empty();
                            }
                            SlaSnapshot paused = snapshot.pause(ZonedDateTime.now());
                            return save(schema, paused);
                        }))
                .doOnSuccess(v -> log.info("SLA paused for ticket {}", ticketId))
                .onErrorResume(e -> {
                    log.warn("Failed to pause SLA for ticket {}: {}", ticketId, e.getMessage());
                    return Mono.empty();
                });
    }

    public Mono<Void> resumeSla(String tenantId, long ticketId) {
        return resolveSchema(tenantId)
                .flatMap(schema -> slaSnapshotRepository.findByTicketId(schema, ticketId)
                        .flatMap(snapshot -> {
                            if (snapshot.pausedAt() == null) {
                                log.warn("SLA not paused for ticket {}, skipping resume", ticketId);
                                return Mono.<Void>empty();
                            }
                            SlaSnapshot resumed = snapshot.resume(ZonedDateTime.now());
                            return save(schema, resumed)
                                    .then(databaseClient.sql(String.format(
                                            "UPDATE %s.tickets SET sla_deadline = '%s', updated_at = NOW() WHERE id = %d",
                                            schema, resumed.deadline().toOffsetDateTime().toString(), ticketId))
                                            .fetch()
                                            .rowsUpdated()
                                            .then());
                        }))
                .doOnSuccess(v -> log.info("SLA resumed for ticket {}", ticketId))
                .onErrorResume(e -> {
                    log.warn("Failed to resume SLA for ticket {}: {}", ticketId, e.getMessage());
                    return Mono.empty();
                });
    }

    private Mono<Void> save(String schema, SlaSnapshot snapshot) {
        return slaSnapshotRepository.save(schema, snapshot).then();
    }

    private Mono<String> resolveSchema(String tenantId) {
        return legacyTenantService.findBySlug(tenantId)
                .map(record -> record.schema());
    }
}

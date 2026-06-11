package com.tusistema.sla;

import com.tusistema.service.LegacyTenantService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.util.List;

@Service
public class SlaPolicyService {

    private static final Logger log = LoggerFactory.getLogger(SlaPolicyService.class);
    private final SlaPolicyRepository slaPolicyRepository;
    private final SlaDefaultRepository slaDefaultRepository;
    private final LegacyTenantService legacyTenantService;

    public SlaPolicyService(SlaPolicyRepository slaPolicyRepository,
                            SlaDefaultRepository slaDefaultRepository,
                            LegacyTenantService legacyTenantService) {
        this.slaPolicyRepository = slaPolicyRepository;
        this.slaDefaultRepository = slaDefaultRepository;
        this.legacyTenantService = legacyTenantService;
    }

    public Mono<List<SlaPolicy>> getPolicies(String tenantId) {
        return resolveSchema(tenantId)
                .flatMap(schema -> slaPolicyRepository.findAll(schema)
                        .collectList()
                        .flatMap(policies -> {
                            if (policies.isEmpty()) {
                                log.info("No SLA policies for schema {}, seeding from defaults", schema);
                                return slaPolicyRepository.insertDefaults(schema)
                                        .thenMany(slaPolicyRepository.findAll(schema))
                                        .collectList();
                            }
                            return Mono.just(policies);
                        }))
                .map(policies -> policies.stream()
                        .map(p -> new SlaPolicy(p.id(), tenantId, p.priority(),
                                p.responseTimeMinutes(), p.resolutionTimeMinutes()))
                        .toList());
    }

    public Mono<SlaPolicy> savePolicy(String tenantId, SlaPolicy policy) {
        return resolveSchema(tenantId)
                .flatMap(schema -> {
                    log.info("Saving SLA policy priority={} response={} resolution={} schema={}",
                            policy.priority(), policy.responseTimeMinutes(),
                            policy.resolutionTimeMinutes(), schema);
                    return slaPolicyRepository.save(schema,
                            new SlaPolicy(policy.id(), tenantId, policy.priority(),
                                    policy.responseTimeMinutes(), policy.resolutionTimeMinutes()));
                })
                .doOnSuccess(saved -> log.info("SLA policy saved: priority={} response={} resolution={}",
                        saved.priority(), saved.responseTimeMinutes(), saved.resolutionTimeMinutes()))
                .doOnError(err -> log.error("Failed to save SLA policy: {}", err.getMessage()));
    }

    public Mono<List<SlaPolicy>> getGlobalDefaults() {
        return slaDefaultRepository.findAll()
                .map(p -> new SlaPolicy(p.id(), "GLOBAL", p.priority(),
                        p.responseTimeMinutes(), p.resolutionTimeMinutes()))
                .collectList();
    }

    public Mono<SlaPolicy> saveGlobalDefault(SlaPolicy policy) {
        return slaDefaultRepository.upsert(policy);
    }

    private Mono<String> resolveSchema(String tenantId) {
        return legacyTenantService.findBySlug(tenantId)
                .map(record -> {
                    log.debug("Resolved schema {} for tenant slug {}", record.schema(), tenantId);
                    return record.schema();
                });
    }
}

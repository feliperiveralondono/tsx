package com.tusistema.gateway.service;

import com.tusistema.gateway.model.AuditLog;
import com.tusistema.gateway.model.AuditLogRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

@Service
public class AuditService {

    private static final Logger log = LoggerFactory.getLogger(AuditService.class);

    private final AuditLogRepository repository;

    public AuditService(AuditLogRepository repository) {
        this.repository = repository;
    }

    public void log(String sourceIp, String tenantId, String method,
                    String path, int statusCode, long responseTimeMs) {
        AuditLog entry = AuditLog.create(sourceIp, tenantId, method, path, statusCode, responseTimeMs);

        repository.save(entry)
            .subscribeOn(Schedulers.boundedElastic())
            .subscribe(
                saved -> log.debug("Audit log saved: {}", saved.id()),
                error -> log.warn("Failed to save audit log: {}", error.getMessage())
            );
    }
}

package com.tusistema.escalation;

import org.springframework.data.mongodb.repository.ReactiveMongoRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface EscalationAuditRepository extends ReactiveMongoRepository<EscalationAuditLog, String> {
}

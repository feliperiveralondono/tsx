package com.tusistema.repository;

import com.tusistema.model.TenantRecord;
import org.springframework.data.r2dbc.repository.R2dbcRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface TenantRepository extends R2dbcRepository<TenantRecord, Long> {
}

package com.tusistema.project.domain.exception;

public class StorageQuotaExceededException extends RuntimeException {
    public StorageQuotaExceededException(String tenantId, long quotaBytes) {
        super("Tenant " + tenantId + " ha excedido la cuota de almacenamiento de " + quotaBytes + " bytes");
    }
}

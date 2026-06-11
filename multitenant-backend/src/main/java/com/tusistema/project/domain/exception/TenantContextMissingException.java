package com.tusistema.project.domain.exception;

public class TenantContextMissingException extends RuntimeException {

    public TenantContextMissingException() {
        super("Tenant context is missing or invalid");
    }
}

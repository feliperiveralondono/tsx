package com.tusistema.project.domain.exception;

public class TenantModuleDisabledException extends RuntimeException {

    public TenantModuleDisabledException(String tenantId) {
        super("El módulo de proyectos no está activo para el tenant " + tenantId);
    }
}

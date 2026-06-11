package com.tusistema.gateway.error;

public record ThurniErrorResponse(
    boolean error,
    String code,
    String message,
    String solution
) {

    public static ThurniErrorResponse tenantNotFound(String subdomain) {
        return new ThurniErrorResponse(
                true,
                "TENANT_NOT_FOUND",
                "No encontramos tu espacio de trabajo \"" + subdomain + "\".",
                "Verifica el subdominio o inicia sesión en app.tsx.app"
        );
    }

    public static ThurniErrorResponse tenantSuspended() {
        return new ThurniErrorResponse(
                true,
                "TENANT_SUSPENDED",
                "Este espacio de trabajo no está disponible temporalmente.",
                "Contacta a tu administrador o escribe a soporte@tsx.app"
        );
    }
}

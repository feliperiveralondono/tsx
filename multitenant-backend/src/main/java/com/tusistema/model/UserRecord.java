package com.tusistema.model;

public record UserRecord(
    Long id,
    String username,
    String email,
    String roles,
    Boolean enabled,
    String createdAt,
    String nombre
) {}

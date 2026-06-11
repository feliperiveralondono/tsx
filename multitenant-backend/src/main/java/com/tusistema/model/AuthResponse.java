package com.tusistema.model;

import java.util.List;

public record AuthResponse(
    String token,
    String username,
    String tenantId,
    List<String> roles
) {}

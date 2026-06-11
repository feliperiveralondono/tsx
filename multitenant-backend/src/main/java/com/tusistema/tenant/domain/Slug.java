package com.tusistema.tenant.domain;

public record Slug(String value) {

    public Slug {
        if (value == null || !value.matches("^[a-zA-Z0-9_]+$")) {
            throw new IllegalArgumentException("Slug must be alphanumeric: " + value);
        }
    }
}

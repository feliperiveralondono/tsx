-- Create the public.tenant_modules table
CREATE TABLE IF NOT EXISTS public.tenant_modules (
    id         BIGSERIAL PRIMARY KEY,
    tenant_id  VARCHAR(255) NOT NULL,
    module     VARCHAR(100) NOT NULL,
    enabled    BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (tenant_id, module)
);

INSERT INTO public.tenant_modules (tenant_id, module, enabled)
SELECT slug, 'projects', FALSE
FROM public.tenants
ON CONFLICT (tenant_id, module) DO NOTHING;

-- Create the public.tenants table
CREATE TABLE IF NOT EXISTS public.tenants (
    id BIGSERIAL PRIMARY KEY,
    tenant_id VARCHAR(255) NOT NULL UNIQUE,
    schema VARCHAR(255),
    slug VARCHAR(255),
    nombre VARCHAR(255),
    pais VARCHAR(100),
    idioma VARCHAR(10),
    moneda VARCHAR(10),
    zona_horaria VARCHAR(50),
    logo_url VARCHAR(500),
    status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    health_check_url VARCHAR(500),
    storage_used_bytes BIGINT DEFAULT 0,
    storage_quota_bytes BIGINT DEFAULT 5368709120
);

-- Create the default tenant (slug: 'default')
INSERT INTO public.tenants (tenant_id, schema, slug, nombre, pais, idioma, moneda, zona_horaria, status)
VALUES ('default', 'tenant_default', 'default', 'Empresa Demo', 'MX', 'ES', 'MXN', 'America/Mexico_City', 'ACTIVE')
ON CONFLICT (tenant_id) DO NOTHING;

-- Create the demo tenant
INSERT INTO public.tenants (tenant_id, schema, slug, nombre, pais, idioma, moneda, zona_horaria, status)
VALUES ('demo', 'tenant_demo', 'demo', 'Empresa Demo 2', 'MX', 'ES', 'MXN', 'America/Mexico_City', 'ACTIVE')
ON CONFLICT (tenant_id) DO NOTHING;

-- Create tenant_default schema
CREATE SCHEMA IF NOT EXISTS tenant_default;

CREATE TABLE IF NOT EXISTS tenant_default.users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    roles VARCHAR(255) NOT NULL DEFAULT 'USER',
    enabled BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO tenant_default.users (username, password, email, enabled, roles)
VALUES ('admin', '$2a$12$3GXzqxcKbj70A2Tu8iHe3ewcootIQPJPMLDN2y5LVf/E6fpXCJHay', 'admin@tusistema.com', TRUE, 'SUPER_ADMIN')
ON CONFLICT (username) DO NOTHING;

CREATE TABLE IF NOT EXISTS tenant_default.roles (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO tenant_default.roles (name, description) VALUES ('SUPER_ADMIN', 'Super Administrator') ON CONFLICT DO NOTHING;
INSERT INTO tenant_default.roles (name, description) VALUES ('ADMIN', 'Administrator') ON CONFLICT DO NOTHING;
INSERT INTO tenant_default.roles (name, description) VALUES ('USER', 'Regular user') ON CONFLICT DO NOTHING;
INSERT INTO tenant_default.roles (name, description) VALUES ('AGENTE', 'Support agent') ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS tenant_default.user_roles (
    user_id BIGINT NOT NULL REFERENCES tenant_default.users(id) ON DELETE CASCADE,
    role_id BIGINT NOT NULL REFERENCES tenant_default.roles(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, role_id)
);

CREATE TABLE IF NOT EXISTS tenant_default.tickets (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    type VARCHAR(50) DEFAULT 'GENERAL',
    status VARCHAR(50) NOT NULL DEFAULT 'OPEN',
    priority VARCHAR(50) NOT NULL DEFAULT 'MEDIUM',
    source VARCHAR(50) NOT NULL DEFAULT 'API',
    assigned_to VARCHAR(100),
    created_by VARCHAR(100) NOT NULL,
    user_id BIGINT,
    sla_priority VARCHAR(50),
    sla_response_time_minutes INT,
    sla_resolution_time_minutes INT,
    sla_deadline TIMESTAMP WITH TIME ZONE,
    satisfaction_score INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tenant_default.ticket_tags (
    id BIGSERIAL PRIMARY KEY,
    ticket_id BIGINT NOT NULL REFERENCES tenant_default.tickets(id) ON DELETE CASCADE,
    tag VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(ticket_id, tag)
);

CREATE TABLE IF NOT EXISTS tenant_default.sla_policies (
    id BIGSERIAL PRIMARY KEY,
    priority VARCHAR(50) NOT NULL,
    response_time_minutes INT NOT NULL,
    resolution_time_minutes INT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(priority)
);

CREATE TABLE IF NOT EXISTS tenant_default.business_calendar (
    id INTEGER PRIMARY KEY DEFAULT 1,
    config TEXT NOT NULL DEFAULT '{}',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT single_row CHECK (id = 1)
);

INSERT INTO tenant_default.business_calendar (id, config) VALUES (1, '{}') ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS tenant_default.sla_snapshots (
    id BIGSERIAL PRIMARY KEY,
    ticket_id BIGINT NOT NULL REFERENCES tenant_default.tickets(id),
    sla_policy_id BIGINT REFERENCES tenant_default.sla_policies(id),
    deadline TIMESTAMP WITH TIME ZONE NOT NULL,
    started_at TIMESTAMP WITH TIME ZONE NOT NULL,
    paused_at TIMESTAMP WITH TIME ZONE,
    total_paused_minutes BIGINT DEFAULT 0,
    status VARCHAR(50) NOT NULL DEFAULT 'IN_PROGRESS'
);

CREATE TABLE IF NOT EXISTS tenant_default.escalation_logs (
    id BIGSERIAL PRIMARY KEY,
    ticket_id BIGINT NOT NULL REFERENCES tenant_default.tickets(id),
    action VARCHAR(50) NOT NULL,
    target_role VARCHAR(50) NOT NULL,
    threshold_percent INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tenant_default.internal_notes (
    id BIGSERIAL PRIMARY KEY,
    ticket_id BIGINT REFERENCES tenant_default.tickets(id),
    content TEXT NOT NULL,
    author VARCHAR(100),
    is_ai_generated BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create tenant_demo schema
CREATE SCHEMA IF NOT EXISTS tenant_demo;

CREATE TABLE IF NOT EXISTS tenant_demo.users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    roles VARCHAR(255) NOT NULL DEFAULT 'USER',
    enabled BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO tenant_demo.users (username, password, email, enabled, roles)
VALUES ('admin', '$2a$12$3GXzqxcKbj70A2Tu8iHe3ewcootIQPJPMLDN2y5LVf/E6fpXCJHay', 'admin@tusistema.com', TRUE, 'SUPER_ADMIN')
ON CONFLICT (username) DO NOTHING;

CREATE TABLE IF NOT EXISTS tenant_demo.roles (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO tenant_demo.roles (name, description) VALUES ('SUPER_ADMIN', 'Super Administrator') ON CONFLICT DO NOTHING;
INSERT INTO tenant_demo.roles (name, description) VALUES ('ADMIN', 'Administrator') ON CONFLICT DO NOTHING;
INSERT INTO tenant_demo.roles (name, description) VALUES ('USER', 'Regular user') ON CONFLICT DO NOTHING;
INSERT INTO tenant_demo.roles (name, description) VALUES ('AGENTE', 'Support agent') ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS tenant_demo.user_roles (
    user_id BIGINT NOT NULL REFERENCES tenant_demo.users(id) ON DELETE CASCADE,
    role_id BIGINT NOT NULL REFERENCES tenant_demo.roles(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, role_id)
);

CREATE TABLE IF NOT EXISTS tenant_demo.tickets (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    type VARCHAR(50) DEFAULT 'GENERAL',
    status VARCHAR(50) NOT NULL DEFAULT 'OPEN',
    priority VARCHAR(50) NOT NULL DEFAULT 'MEDIUM',
    source VARCHAR(50) NOT NULL DEFAULT 'API',
    assigned_to VARCHAR(100),
    created_by VARCHAR(100) NOT NULL,
    user_id BIGINT,
    sla_priority VARCHAR(50),
    sla_response_time_minutes INT,
    sla_resolution_time_minutes INT,
    sla_deadline TIMESTAMP WITH TIME ZONE,
    satisfaction_score INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tenant_demo.ticket_tags (
    id BIGSERIAL PRIMARY KEY,
    ticket_id BIGINT NOT NULL REFERENCES tenant_demo.tickets(id) ON DELETE CASCADE,
    tag VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(ticket_id, tag)
);

CREATE TABLE IF NOT EXISTS tenant_demo.sla_policies (
    id BIGSERIAL PRIMARY KEY,
    priority VARCHAR(50) NOT NULL,
    response_time_minutes INT NOT NULL,
    resolution_time_minutes INT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(priority)
);

CREATE TABLE IF NOT EXISTS tenant_demo.business_calendar (
    id INTEGER PRIMARY KEY DEFAULT 1,
    config TEXT NOT NULL DEFAULT '{}',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT single_row CHECK (id = 1)
);

INSERT INTO tenant_demo.business_calendar (id, config) VALUES (1, '{}') ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS tenant_demo.sla_snapshots (
    id BIGSERIAL PRIMARY KEY,
    ticket_id BIGINT NOT NULL REFERENCES tenant_demo.tickets(id),
    sla_policy_id BIGINT REFERENCES tenant_demo.sla_policies(id),
    deadline TIMESTAMP WITH TIME ZONE NOT NULL,
    started_at TIMESTAMP WITH TIME ZONE NOT NULL,
    paused_at TIMESTAMP WITH TIME ZONE,
    total_paused_minutes BIGINT DEFAULT 0,
    status VARCHAR(50) NOT NULL DEFAULT 'IN_PROGRESS'
);

CREATE TABLE IF NOT EXISTS tenant_demo.escalation_logs (
    id BIGSERIAL PRIMARY KEY,
    ticket_id BIGINT NOT NULL REFERENCES tenant_demo.tickets(id),
    action VARCHAR(50) NOT NULL,
    target_role VARCHAR(50) NOT NULL,
    threshold_percent INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tenant_demo.internal_notes (
    id BIGSERIAL PRIMARY KEY,
    ticket_id BIGINT REFERENCES tenant_demo.tickets(id),
    content TEXT NOT NULL,
    author VARCHAR(100),
    is_ai_generated BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tenant_demo.email_settings (
    id BIGSERIAL PRIMARY KEY,
    tenant_id VARCHAR(100) NOT NULL UNIQUE,
    provider VARCHAR(50) NOT NULL,
    smtp_host VARCHAR(255),
    smtp_port INTEGER DEFAULT 587,
    smtp_username VARCHAR(255),
    smtp_password VARCHAR(255),
    from_email VARCHAR(255),
    from_name VARCHAR(255),
    active BOOLEAN DEFAULT FALSE,
    properties TEXT
);

CREATE TABLE IF NOT EXISTS tenant_demo.whatsapp_settings (
    id BIGSERIAL PRIMARY KEY,
    tenant_id VARCHAR(100) NOT NULL UNIQUE,
    phone_number_id VARCHAR(255),
    api_token TEXT,
    verify_token VARCHAR(255),
    business_account_id VARCHAR(255),
    active BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

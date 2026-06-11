-- Fix missing columns in tenant_default.tickets
ALTER TABLE tenant_default.tickets ADD COLUMN IF NOT EXISTS source VARCHAR(50) NOT NULL DEFAULT 'API';
ALTER TABLE tenant_default.tickets ADD COLUMN IF NOT EXISTS sla_priority VARCHAR(50);
ALTER TABLE tenant_default.tickets ADD COLUMN IF NOT EXISTS sla_response_time_minutes INT;
ALTER TABLE tenant_default.tickets ADD COLUMN IF NOT EXISTS sla_resolution_time_minutes INT;
ALTER TABLE tenant_default.tickets ADD COLUMN IF NOT EXISTS sla_deadline TIMESTAMP WITH TIME ZONE;
ALTER TABLE tenant_default.tickets ADD COLUMN IF NOT EXISTS satisfaction_score INT;

-- Create roles table in tenant_default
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

-- Create user_roles table in tenant_default
CREATE TABLE IF NOT EXISTS tenant_default.user_roles (
    user_id BIGINT NOT NULL REFERENCES tenant_default.users(id) ON DELETE CASCADE,
    role_id BIGINT NOT NULL REFERENCES tenant_default.roles(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, role_id)
);

-- Add ticket_attachments to tenant_default if not exists
CREATE TABLE IF NOT EXISTS tenant_default.ticket_attachments (
    id BIGSERIAL PRIMARY KEY,
    ticket_id BIGINT NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    mime_type VARCHAR(100),
    file_size BIGINT,
    created_by VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Add ticket_responses to tenant_default if not exists
CREATE TABLE IF NOT EXISTS tenant_default.ticket_responses (
    id BIGSERIAL PRIMARY KEY,
    ticket_id BIGINT NOT NULL,
    content TEXT NOT NULL,
    author VARCHAR(100) NOT NULL,
    author_role VARCHAR(50) NOT NULL DEFAULT 'USER',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create tenant_demo schema
CREATE SCHEMA IF NOT EXISTS tenant_demo;

-- Create tables in tenant_demo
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
ON CONFLICT (username) DO UPDATE SET password = EXCLUDED.password;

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

CREATE TABLE IF NOT EXISTS tenant_demo.ticket_attachments (
    id BIGSERIAL PRIMARY KEY,
    ticket_id BIGINT NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    mime_type VARCHAR(100),
    file_size BIGINT,
    created_by VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tenant_demo.ticket_responses (
    id BIGSERIAL PRIMARY KEY,
    ticket_id BIGINT NOT NULL,
    content TEXT NOT NULL,
    author VARCHAR(100) NOT NULL,
    author_role VARCHAR(50) NOT NULL DEFAULT 'USER',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Register tenant_demo in public.tenants
INSERT INTO public.tenants (tenant_id, schema, slug, nombre, pais, idioma, moneda, zona_horaria, status)
VALUES ('demo', 'tenant_demo', 'demo', 'Empresa Demo', 'MX', 'ES', 'MXN', 'America/Mexico_City', 'ACTIVE')
ON CONFLICT (tenant_id) DO NOTHING;

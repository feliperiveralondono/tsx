CREATE TABLE IF NOT EXISTS roles (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO roles (name, description) VALUES ('SUPER_ADMIN', 'Super Administrator') ON CONFLICT DO NOTHING;
INSERT INTO roles (name, description) VALUES ('ADMIN', 'Administrator') ON CONFLICT DO NOTHING;
INSERT INTO roles (name, description) VALUES ('USER', 'Regular user') ON CONFLICT DO NOTHING;
INSERT INTO roles (name, description) VALUES ('AGENTE', 'Support agent') ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    roles VARCHAR(255) NOT NULL DEFAULT 'USER',
    enabled BOOLEAN DEFAULT TRUE,
    nombre VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO users (username, password, email, roles, nombre)
VALUES ('admin', '$2a$12$3GXzqxcKbj70A2Tu8iHe3ewcootIQPJPMLDN2y5LVf/E6fpXCJHay', 'admin@tusistema.com', 'SUPER_ADMIN', 'Admin')
ON CONFLICT (username) DO NOTHING;

CREATE TABLE IF NOT EXISTS user_roles (
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, role_id)
);

CREATE TABLE IF NOT EXISTS tickets (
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
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ticket_tags (
    id BIGSERIAL PRIMARY KEY,
    ticket_id BIGINT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    tag VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(ticket_id, tag)
);

CREATE TABLE IF NOT EXISTS ticket_attachments (
    id BIGSERIAL PRIMARY KEY,
    ticket_id BIGINT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    mime_type VARCHAR(100),
    file_size BIGINT,
    uploaded_by VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ticket_responses (
    id BIGSERIAL PRIMARY KEY,
    ticket_id BIGINT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    author VARCHAR(100) NOT NULL,
    author_role VARCHAR(50) NOT NULL DEFAULT 'USER',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sla_policies (
    id BIGSERIAL PRIMARY KEY,
    priority VARCHAR(50) NOT NULL,
    response_time_minutes INT NOT NULL,
    resolution_time_minutes INT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(priority)
);

CREATE TABLE IF NOT EXISTS business_calendar (
    id INTEGER PRIMARY KEY DEFAULT 1,
    config TEXT NOT NULL DEFAULT '{}',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT single_row CHECK (id = 1)
);

-- Seed default calendar
INSERT INTO business_calendar (id, config) VALUES (1, '{}') ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS sla_snapshots (
    id BIGSERIAL PRIMARY KEY,
    ticket_id BIGINT NOT NULL REFERENCES tickets(id),
    sla_policy_id BIGINT REFERENCES sla_policies(id),
    deadline TIMESTAMP WITH TIME ZONE NOT NULL,
    started_at TIMESTAMP WITH TIME ZONE NOT NULL,
    paused_at TIMESTAMP WITH TIME ZONE,
    total_paused_minutes BIGINT DEFAULT 0,
    status VARCHAR(50) NOT NULL DEFAULT 'IN_PROGRESS'
);

CREATE TABLE IF NOT EXISTS escalation_logs (
    id BIGSERIAL PRIMARY KEY,
    ticket_id BIGINT NOT NULL REFERENCES tickets(id),
    action VARCHAR(50) NOT NULL,
    target_role VARCHAR(50) NOT NULL,
    threshold_percent INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS internal_notes (
    id BIGSERIAL PRIMARY KEY,
    ticket_id BIGINT REFERENCES tickets(id),
    content TEXT NOT NULL,
    author VARCHAR(100),
    is_ai_generated BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Project / Scrum module tables
CREATE TABLE IF NOT EXISTS projects (
    id UUID PRIMARY KEY,
    tenant_id VARCHAR(100) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    visibility VARCHAR(20) NOT NULL DEFAULT 'PRIVATE',
    owner_id VARCHAR(100),
    start_date DATE,
    due_date DATE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sprints (
    id UUID PRIMARY KEY,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    tenant_id VARCHAR(100) NOT NULL,
    name VARCHAR(255) NOT NULL,
    goal TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'PLANNED',
    start_date DATE,
    end_date DATE,
    velocity INTEGER,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS project_tasks (
    id UUID PRIMARY KEY,
    tenant_id VARCHAR(100) NOT NULL,
    project_id UUID,
    sprint_id UUID,
    parent_task_id UUID,
    assignee_id VARCHAR(100),
    reporter_id VARCHAR(100),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'BACKLOG',
    priority VARCHAR(20) DEFAULT 'MEDIUM',
    task_type VARCHAR(20) DEFAULT 'TASK',
    story_points INTEGER,
    estimation_type VARCHAR(20),
    estimated_hours NUMERIC(8,2),
    start_date DATE,
    due_date TIMESTAMP,
    labels TEXT DEFAULT '[]',
    external_ticket_id VARCHAR(100),
    is_user_story BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    deleted_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS task_attachments (
    id UUID PRIMARY KEY,
    tenant_id VARCHAR(100) NOT NULL,
    task_id UUID NOT NULL REFERENCES project_tasks(id),
    comment_id UUID,
    uploaded_by VARCHAR(100) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    storage_key VARCHAR(500) NOT NULL,
    size_bytes BIGINT NOT NULL,
    uploaded_at TIMESTAMP DEFAULT NOW(),
    deleted_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS project_members (
    id VARCHAR(255) PRIMARY KEY,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    user_id VARCHAR(100) NOT NULL,
    tenant_id VARCHAR(100) NOT NULL,
    project_role VARCHAR(20) NOT NULL,
    joined_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS task_time_entries (
    id UUID PRIMARY KEY,
    tenant_id VARCHAR(100) NOT NULL,
    task_id UUID NOT NULL,
    user_id VARCHAR(100) NOT NULL,
    comment TEXT,
    time_spent_minutes INTEGER NOT NULL CHECK (time_spent_minutes > 0),
    created_at TIMESTAMP DEFAULT NOW()
);

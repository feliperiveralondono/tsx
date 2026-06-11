-- ============================================================================
-- Módulo de Proyectos (Scrum)
-- Crea las tablas del módulo de proyectos con soft-delete, índices y FK.
-- Las migraciones se ejecutan por esquema de tenant (no en public).
-- ============================================================================

-- Tabla de proyectos
CREATE TABLE IF NOT EXISTS projects (
    id              UUID PRIMARY KEY,
    tenant_id       VARCHAR(100) NOT NULL,
    name            VARCHAR(255) NOT NULL,
    description     TEXT,
    status          VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    visibility      VARCHAR(20) NOT NULL DEFAULT 'PRIVATE',
    owner_id        VARCHAR(100),
    start_date      DATE,
    due_date        DATE,
    created_at      TIMESTAMP DEFAULT NOW(),
    updated_at      TIMESTAMP DEFAULT NOW()
);
COMMENT ON TABLE projects IS 'Proyectos Scrum del tenant';
COMMENT ON COLUMN projects.status IS 'ACTIVE | ARCHIVED';
COMMENT ON COLUMN projects.visibility IS 'PRIVATE | PUBLIC';
CREATE INDEX IF NOT EXISTS idx_projects_tenant_id ON projects(tenant_id);

-- Tabla de sprints
CREATE TABLE IF NOT EXISTS sprints (
    id              UUID PRIMARY KEY,
    project_id      UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    tenant_id       VARCHAR(100) NOT NULL,
    name            VARCHAR(255) NOT NULL,
    goal            TEXT,
    status          VARCHAR(20) NOT NULL DEFAULT 'PLANNED',
    start_date      DATE,
    end_date        DATE,
    velocity        INTEGER,
    created_at      TIMESTAMP DEFAULT NOW(),
    updated_at      TIMESTAMP DEFAULT NOW()
);
COMMENT ON TABLE sprints IS 'Sprints de cada proyecto';
COMMENT ON COLUMN sprints.status IS 'PLANNED | ACTIVE | COMPLETED';
CREATE INDEX IF NOT EXISTS idx_sprints_project_id ON sprints(project_id);
CREATE INDEX IF NOT EXISTS idx_sprints_tenant_id ON sprints(tenant_id);
CREATE INDEX IF NOT EXISTS idx_sprints_status ON sprints(project_id, tenant_id, status);

-- Tabla de tareas de proyecto
CREATE TABLE IF NOT EXISTS project_tasks (
    id                UUID PRIMARY KEY,
    tenant_id         VARCHAR(100) NOT NULL,
    project_id        UUID,
    sprint_id         UUID,
    parent_task_id    UUID,
    assignee_id       VARCHAR(100),
    reporter_id       VARCHAR(100),
    title             VARCHAR(255) NOT NULL,
    description       TEXT,
    status            VARCHAR(20) NOT NULL DEFAULT 'BACKLOG',
    priority          VARCHAR(20) DEFAULT 'MEDIUM',
    task_type         VARCHAR(20) DEFAULT 'TASK',
    story_points      INTEGER,
    due_date          TIMESTAMP,
    labels            TEXT DEFAULT '[]',
    external_ticket_id VARCHAR(100),
    is_user_story     BOOLEAN DEFAULT FALSE,
    created_at        TIMESTAMP DEFAULT NOW(),
    updated_at        TIMESTAMP DEFAULT NOW(),
    deleted_at        TIMESTAMP
);
COMMENT ON TABLE project_tasks IS 'Tareas/historias de usuario del módulo de proyectos';
COMMENT ON COLUMN project_tasks.status IS 'BACKLOG | TODO | IN_PROGRESS | QA | DONE';
COMMENT ON COLUMN project_tasks.task_type IS 'TASK | BUG | USER_STORY | EPIC';
COMMENT ON COLUMN project_tasks.labels IS 'JSON array de etiquetas';
CREATE INDEX IF NOT EXISTS idx_project_tasks_tenant_id ON project_tasks(tenant_id);
CREATE INDEX IF NOT EXISTS idx_project_tasks_sprint_id ON project_tasks(sprint_id);
CREATE INDEX IF NOT EXISTS idx_project_tasks_assignee ON project_tasks(assignee_id);
CREATE INDEX IF NOT EXISTS idx_project_tasks_deleted_at ON project_tasks(deleted_at);

-- Tabla de adjuntos
CREATE TABLE IF NOT EXISTS task_attachments (
    id              UUID PRIMARY KEY,
    tenant_id       VARCHAR(100) NOT NULL,
    task_id         UUID NOT NULL,
    comment_id      UUID,
    uploaded_by     VARCHAR(100) NOT NULL,
    file_name       VARCHAR(255) NOT NULL,
    original_name   VARCHAR(255) NOT NULL,
    mime_type       VARCHAR(100) NOT NULL,
    storage_key     VARCHAR(500) NOT NULL,
    size_bytes      BIGINT NOT NULL,
    uploaded_at     TIMESTAMP DEFAULT NOW(),
    deleted_at      TIMESTAMP
);
COMMENT ON TABLE task_attachments IS 'Archivos adjuntos a tareas';
CREATE INDEX IF NOT EXISTS idx_task_attachments_task_id ON task_attachments(task_id);
CREATE INDEX IF NOT EXISTS idx_task_attachments_deleted_at ON task_attachments(deleted_at);

-- Tabla de miembros de proyecto
CREATE TABLE IF NOT EXISTS project_members (
    id              VARCHAR(255) PRIMARY KEY,
    project_id      UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    user_id         VARCHAR(100) NOT NULL,
    tenant_id       VARCHAR(100) NOT NULL,
    project_role    VARCHAR(20) NOT NULL,
    joined_at       TIMESTAMP DEFAULT NOW()
);
COMMENT ON TABLE project_members IS 'Miembros y roles dentro de cada proyecto';
COMMENT ON COLUMN project_members.project_role IS 'PM | PO | DEVELOPER | VIEWER';
CREATE INDEX IF NOT EXISTS idx_project_members_user_id ON project_members(user_id);

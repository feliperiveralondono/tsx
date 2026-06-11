-- ============================================================================
-- V2: Time tracking + estimation type for project_tasks
-- ============================================================================

ALTER TABLE project_tasks ADD COLUMN IF NOT EXISTS estimation_type VARCHAR(20);
ALTER TABLE project_tasks ADD COLUMN IF NOT EXISTS estimated_hours NUMERIC(8,2);

CREATE TABLE IF NOT EXISTS task_time_entries (
    id                 UUID PRIMARY KEY,
    tenant_id          VARCHAR(100) NOT NULL,
    task_id            UUID NOT NULL,
    user_id            VARCHAR(100) NOT NULL,
    comment            TEXT,
    time_spent_minutes INTEGER NOT NULL CHECK (time_spent_minutes > 0),
    created_at         TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_time_entries_task_id ON task_time_entries(task_id);
CREATE INDEX IF NOT EXISTS idx_time_entries_tenant_id ON task_time_entries(tenant_id);

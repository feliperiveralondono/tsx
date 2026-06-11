package com.tusistema.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Component;

@Component
public class DbMigration implements CommandLineRunner {

    private final DatabaseClient databaseClient;

    public DbMigration(DatabaseClient databaseClient) {
        this.databaseClient = databaseClient;
    }

    @Override
    public void run(String... args) {
        databaseClient.sql("ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS tipo_documento VARCHAR(50)")
            .fetch().rowsUpdated()
            .then(databaseClient.sql("ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS numero_documento VARCHAR(100)")
                .fetch().rowsUpdated())
            .then(databaseClient.sql("ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS storage_used_bytes BIGINT DEFAULT 0")
                .fetch().rowsUpdated())
            .then(databaseClient.sql("ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS storage_quota_bytes BIGINT DEFAULT 5368709120")
                .fetch().rowsUpdated())
            .then(databaseClient.sql("""
                DO $$
                DECLARE
                    schema_row RECORD;
                BEGIN
                    FOR schema_row IN
                        SELECT schema_name FROM information_schema.schemata
                        WHERE schema_name NOT IN ('public', 'information_schema', 'pg_catalog', 'pg_toast')
                    LOOP
                        -- Ensure roles table exists
                        EXECUTE format('CREATE TABLE IF NOT EXISTS %I.roles (
                            id BIGSERIAL PRIMARY KEY,
                            name VARCHAR(50) NOT NULL UNIQUE,
                            description VARCHAR(255),
                            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                        )', schema_row.schema_name);
                        -- Fix id column default for tables created without BIGSERIAL
                        EXECUTE format('
                            DO $inner$
                            BEGIN
                                IF EXISTS (
                                    SELECT 1 FROM information_schema.columns
                                    WHERE table_schema = ''%I'' AND table_name = ''roles''
                                    AND column_name = ''id'' AND column_default IS NULL
                                ) THEN
                                    CREATE SEQUENCE IF NOT EXISTS %I.roles_id_seq;
                                    ALTER TABLE %I.roles ALTER COLUMN id SET DEFAULT nextval(''%I.roles_id_seq'');
                                    ALTER SEQUENCE %I.roles_id_seq OWNED BY %I.roles.id;
                                    PERFORM setval(''%I.roles_id_seq'', COALESCE((SELECT MAX(id) FROM %I.roles), 0) + 1);
                                END IF;
                            END $inner$;
                        ', schema_row.schema_name, schema_row.schema_name, schema_row.schema_name, schema_row.schema_name, schema_row.schema_name, schema_row.schema_name, schema_row.schema_name, schema_row.schema_name);
                        EXECUTE format('INSERT INTO %I.roles (name, description) VALUES (''SUPER_ADMIN'', ''Super Administrator'') ON CONFLICT DO NOTHING', schema_row.schema_name);
                        EXECUTE format('INSERT INTO %I.roles (name, description) VALUES (''ADMIN'', ''Administrator'') ON CONFLICT DO NOTHING', schema_row.schema_name);
                        EXECUTE format('INSERT INTO %I.roles (name, description) VALUES (''USER'', ''Regular user'') ON CONFLICT DO NOTHING', schema_row.schema_name);
                        EXECUTE format('INSERT INTO %I.roles (name, description) VALUES (''AGENTE'', ''Support agent'') ON CONFLICT DO NOTHING', schema_row.schema_name);

                        -- Ensure users table has new columns
                        EXECUTE format('ALTER TABLE IF EXISTS %I.users ADD COLUMN IF NOT EXISTS roles VARCHAR(255) NOT NULL DEFAULT ''USER''', schema_row.schema_name);
                        EXECUTE format('ALTER TABLE IF EXISTS %I.users ADD COLUMN IF NOT EXISTS enabled BOOLEAN DEFAULT TRUE', schema_row.schema_name);

                        -- Ensure user_roles table exists
                        EXECUTE format('CREATE TABLE IF NOT EXISTS %I.user_roles (
                            user_id BIGINT NOT NULL,
                            role_id BIGINT NOT NULL,
                            PRIMARY KEY (user_id, role_id)
                        )', schema_row.schema_name);

                        -- Add SLA columns to tickets if missing
                        EXECUTE format('ALTER TABLE IF EXISTS %I.tickets ADD COLUMN IF NOT EXISTS sla_priority VARCHAR(50)', schema_row.schema_name);
                        EXECUTE format('ALTER TABLE IF EXISTS %I.tickets ADD COLUMN IF NOT EXISTS sla_response_time_minutes INT', schema_row.schema_name);
                        EXECUTE format('ALTER TABLE IF EXISTS %I.tickets ADD COLUMN IF NOT EXISTS sla_resolution_time_minutes INT', schema_row.schema_name);
                        EXECUTE format('ALTER TABLE IF EXISTS %I.tickets ADD COLUMN IF NOT EXISTS sla_deadline TIMESTAMP WITH TIME ZONE', schema_row.schema_name);

                        -- Ensure ticket_attachments table exists
                        EXECUTE format('CREATE TABLE IF NOT EXISTS %I.ticket_attachments (
                            id BIGSERIAL PRIMARY KEY,
                            ticket_id BIGINT NOT NULL,
                            file_name VARCHAR(255) NOT NULL,
                            file_path VARCHAR(500) NOT NULL,
                            mime_type VARCHAR(100),
                            file_size BIGINT,
                            uploaded_by VARCHAR(100),
                            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                        )', schema_row.schema_name);

                        -- Ensure ticket_responses table exists
                        EXECUTE format('CREATE TABLE IF NOT EXISTS %I.ticket_responses (
                            id BIGSERIAL PRIMARY KEY,
                            ticket_id BIGINT NOT NULL,
                            content TEXT NOT NULL,
                            author VARCHAR(100) NOT NULL,
                            author_role VARCHAR(50) NOT NULL DEFAULT ''USER'',
                            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                        )', schema_row.schema_name);

                        -- Ensure sla_policies and business_calendar tables exist
                        EXECUTE format('CREATE TABLE IF NOT EXISTS %I.sla_policies (
                            id BIGSERIAL PRIMARY KEY,
                            priority VARCHAR(50) NOT NULL,
                            response_time_minutes INT NOT NULL,
                            resolution_time_minutes INT NOT NULL,
                            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                            UNIQUE(priority)
                        )', schema_row.schema_name);
                        EXECUTE format('CREATE TABLE IF NOT EXISTS %I.business_calendar (
                            id INTEGER PRIMARY KEY DEFAULT 1,
                            config TEXT NOT NULL DEFAULT ''{}'',
                            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                            CONSTRAINT single_row CHECK (id = 1)
                        )', schema_row.schema_name);
                        EXECUTE format('INSERT INTO %I.business_calendar (id, config) VALUES (1, ''{}'') ON CONFLICT (id) DO NOTHING', schema_row.schema_name);

                        -- Ensure sla_snapshots table exists
                        EXECUTE format('CREATE TABLE IF NOT EXISTS %I.sla_snapshots (
                            id BIGSERIAL PRIMARY KEY,
                            ticket_id BIGINT NOT NULL,
                            sla_policy_id BIGINT,
                            deadline TIMESTAMP WITH TIME ZONE NOT NULL,
                            started_at TIMESTAMP WITH TIME ZONE NOT NULL,
                            paused_at TIMESTAMP WITH TIME ZONE,
                            total_paused_minutes BIGINT DEFAULT 0,
                            status VARCHAR(50) NOT NULL DEFAULT ''IN_PROGRESS''
                        )', schema_row.schema_name);

                        -- Ensure escalation_logs table exists
                        EXECUTE format('CREATE TABLE IF NOT EXISTS %I.escalation_logs (
                            id BIGSERIAL PRIMARY KEY,
                            ticket_id BIGINT NOT NULL,
                            action VARCHAR(50) NOT NULL,
                            target_role VARCHAR(50) NOT NULL,
                            threshold_percent INT NOT NULL DEFAULT 0,
                            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                        )', schema_row.schema_name);

                        -- Ensure internal_notes table exists
                        EXECUTE format('CREATE TABLE IF NOT EXISTS %I.internal_notes (
                            id BIGSERIAL PRIMARY KEY,
                            ticket_id BIGINT,
                            content TEXT NOT NULL,
                            author VARCHAR(100),
                            is_ai_generated BOOLEAN DEFAULT FALSE,
                            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                        )', schema_row.schema_name);

                        -- Project / Scrum module tables
                        EXECUTE format('CREATE TABLE IF NOT EXISTS %I.projects (
                            id UUID PRIMARY KEY,
                            tenant_id VARCHAR(100) NOT NULL,
                            name VARCHAR(255) NOT NULL,
                            description TEXT,
                            status VARCHAR(20) NOT NULL DEFAULT ''ACTIVE'',
                            visibility VARCHAR(20) NOT NULL DEFAULT ''PRIVATE'',
                            owner_id VARCHAR(100),
                            start_date DATE,
                            due_date DATE,
                            created_at TIMESTAMP DEFAULT NOW(),
                            updated_at TIMESTAMP DEFAULT NOW()
                        )', schema_row.schema_name);

                        EXECUTE format('CREATE TABLE IF NOT EXISTS %I.sprints (
                            id UUID PRIMARY KEY,
                            project_id UUID NOT NULL,
                            tenant_id VARCHAR(100) NOT NULL,
                            name VARCHAR(255) NOT NULL,
                            goal TEXT,
                            status VARCHAR(20) NOT NULL DEFAULT ''PLANNING'',
                            start_date DATE,
                            end_date DATE,
                            velocity INTEGER,
                            created_at TIMESTAMP DEFAULT NOW(),
                            updated_at TIMESTAMP DEFAULT NOW()
                        )', schema_row.schema_name);

                        EXECUTE format('CREATE TABLE IF NOT EXISTS %I.project_tasks (
                            id UUID PRIMARY KEY,
                            tenant_id VARCHAR(100) NOT NULL,
                            project_id UUID,
                            sprint_id UUID,
                            parent_task_id UUID,
                            assignee_id VARCHAR(100),
                            reporter_id VARCHAR(100),
                            title VARCHAR(255) NOT NULL,
                            description TEXT,
                            status VARCHAR(20) NOT NULL DEFAULT ''BACKLOG'',
                            priority VARCHAR(20) DEFAULT ''MEDIUM'',
                            task_type VARCHAR(20) DEFAULT ''TASK'',
                            story_points INTEGER,
                            start_date DATE,
                            due_date TIMESTAMP,
                            labels TEXT DEFAULT ''[]'',
                            external_ticket_id VARCHAR(100),
                            is_user_story BOOLEAN DEFAULT FALSE,
                            created_at TIMESTAMP DEFAULT NOW(),
                            updated_at TIMESTAMP DEFAULT NOW(),
                            deleted_at TIMESTAMP
                        )', schema_row.schema_name);

                        EXECUTE format('CREATE TABLE IF NOT EXISTS %I.task_attachments (
                            id UUID PRIMARY KEY,
                            tenant_id VARCHAR(100) NOT NULL,
                            task_id UUID NOT NULL,
                            comment_id UUID,
                            uploaded_by VARCHAR(100) NOT NULL,
                            file_name VARCHAR(255) NOT NULL,
                            original_name VARCHAR(255) NOT NULL,
                            mime_type VARCHAR(100) NOT NULL,
                            storage_key VARCHAR(500) NOT NULL,
                            size_bytes BIGINT NOT NULL,
                            uploaded_at TIMESTAMP DEFAULT NOW(),
                            deleted_at TIMESTAMP
                        )', schema_row.schema_name);

                        EXECUTE format('CREATE TABLE IF NOT EXISTS %I.project_members (
                            project_id UUID NOT NULL,
                            user_id VARCHAR(100) NOT NULL,
                            tenant_id VARCHAR(100) NOT NULL,
                            project_role VARCHAR(20) NOT NULL,
                            joined_at TIMESTAMP DEFAULT NOW(),
                            PRIMARY KEY (project_id, user_id)
                        )', schema_row.schema_name);
                    END LOOP;
                END $$;
                """)
                .fetch().rowsUpdated())
            .then(databaseClient.sql("""
                CREATE TABLE IF NOT EXISTS email_settings (
                    id BIGSERIAL PRIMARY KEY,
                    provider VARCHAR(50) NOT NULL,
                    smtp_host VARCHAR(255),
                    smtp_port INTEGER DEFAULT 587,
                    smtp_username VARCHAR(255),
                    smtp_password VARCHAR(255),
                    from_email VARCHAR(255),
                    from_name VARCHAR(255),
                    active BOOLEAN DEFAULT FALSE,
                    properties TEXT
                )
                """)
                .fetch().rowsUpdated())
            .then(databaseClient.sql("ALTER TABLE email_settings ADD COLUMN IF NOT EXISTS properties TEXT")
                .fetch().rowsUpdated())
            .then(databaseClient.sql("ALTER TABLE email_settings ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(100)")
                .fetch().rowsUpdated())
            .then(databaseClient.sql("""
                CREATE TABLE IF NOT EXISTS whatsapp_settings (
                    id BIGSERIAL PRIMARY KEY,
                    tenant_id VARCHAR(100) NOT NULL UNIQUE,
                    phone_number_id VARCHAR(255),
                    api_token TEXT,
                    verify_token VARCHAR(255),
                    business_account_id VARCHAR(255),
                    active BOOLEAN DEFAULT FALSE,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
                """)
                .fetch().rowsUpdated())
            .then(databaseClient.sql("""
                CREATE TABLE IF NOT EXISTS ticket_attachments (
                    id BIGSERIAL PRIMARY KEY,
                    ticket_id BIGINT NOT NULL,
                    file_name VARCHAR(255) NOT NULL,
                    file_path VARCHAR(500) NOT NULL,
                    mime_type VARCHAR(100),
                    file_size BIGINT,
                    created_by VARCHAR(100),
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
                """)
                .fetch().rowsUpdated())
            .subscribe();
    }
}

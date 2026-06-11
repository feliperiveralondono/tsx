package com.tusistema.service;

import com.tusistema.repository.TenantRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@Component
public class SchemaMigrationRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(SchemaMigrationRunner.class);
    private final DatabaseClient databaseClient;
    private final TenantRepository tenantRepository;

    public SchemaMigrationRunner(DatabaseClient databaseClient, TenantRepository tenantRepository) {
        this.databaseClient = databaseClient;
        this.tenantRepository = tenantRepository;
    }

    @Override
    public void run(ApplicationArguments args) {
        migrateAllSchemas()
                .doOnTerminate(() -> log.info("Schema migration completed"))
                .subscribe(
                        null,
                        e -> log.error("Schema migration failed: {}", e.getMessage(), e)
                );
    }

    public Mono<Void> migrateAllSchemas() {
        return ensureTenantUsersTable()
                .thenMany(tenantRepository.findAll()
                        .flatMap(tenant -> migrateSchema(tenant.schema())
                                .doOnSuccess(v -> log.info("Migrated schema: {}", tenant.schema()))
                                .onErrorResume(e -> {
                                    log.warn("Migration warning for schema {}: {}", tenant.schema(), e.getMessage());
                                    return Mono.empty();
                                })))
                .then();
    }

    private Mono<Void> ensureTenantUsersTable() {
        return databaseClient.sql("""
                CREATE TABLE IF NOT EXISTS public.tenant_users (
                    user_id VARCHAR(255) NOT NULL,
                    tenant_id VARCHAR(100) NOT NULL,
                    global_role VARCHAR(50) NOT NULL DEFAULT 'VIEWER',
                    created_at TIMESTAMP DEFAULT NOW(),
                    PRIMARY KEY (user_id, tenant_id)
                )""")
                .fetch()
                .rowsUpdated()
                .then();
    }

    public Mono<Void> migrateSchema(String schema) {
        return ensureCoreTables(schema)
                .then(ensureEnabledColumn(schema))
                .then(fixEnabledValues(schema))
                .then(ensureSatisfactionScoreColumn(schema))
                .then(ensureActivationTokenHashColumn(schema))
                .then(assignUnassignedTickets(schema))
                .then(ensureProjectTasksTable(schema))
                .then(ensureProjectTasksColumns(schema))
                .then(seedProjectTasks(schema))
                .then(ensureProjectsTable(schema))
                .then(ensureSprintsTable(schema))
                .then(ensureProjectMembersTable(schema))
                .then(ensureTaskAttachmentsTable(schema))
                .then(fixTaskAttachmentsColumns(schema))
                .then(ensureProjectTasksEstimationColumns(schema))
                .then(ensureProjectTasksStartDateColumn(schema))
                .then(ensureTaskTimeEntriesTable(schema));
    }

    private Mono<Void> ensureSatisfactionScoreColumn(String schema) {
        return databaseClient.sql(String.format(
                "ALTER TABLE %s.tickets ADD COLUMN IF NOT EXISTS satisfaction_score INTEGER CHECK (satisfaction_score >= 1 AND satisfaction_score <= 5)",
                schema))
                .fetch()
                .rowsUpdated()
                .then();
    }

    private Mono<Void> assignUnassignedTickets(String schema) {
        return databaseClient.sql(String.format(
                "SELECT username FROM %s.users WHERE roles LIKE '%%AGENTE%%' AND enabled = true ORDER BY username",
                schema))
                .fetch().all()
                .map(row -> (String) row.get("username"))
                .collectList()
                .flatMap(agents -> {
                    if (agents.isEmpty()) {
                        log.info("No active agents found in schema {}, skipping assignment", schema);
                        return Mono.empty();
                    }
                    return databaseClient.sql(String.format(
                            "SELECT id FROM %s.tickets WHERE assigned_to IS NULL OR assigned_to = '' ORDER BY id",
                            schema))
                            .fetch().all()
                            .map(row -> ((Number) row.get("id")).longValue())
                            .collectList()
                            .flatMap(ticketIds -> {
                                if (ticketIds.isEmpty()) {
                                    return Mono.empty();
                                }
                                log.info("Assigning {} unassigned tickets in schema {} to agents: {}",
                                        ticketIds.size(), schema, agents);
                                return Flux.fromIterable(ticketIds)
                                        .flatMap(ticketId -> assignTicket(schema, agents, ticketId))
                                        .then();
                            });
                })
                .onErrorResume(e -> {
                    log.warn("Could not assign unassigned tickets in schema {}: {}", schema, e.getMessage());
                    return Mono.empty();
                });
    }

    private Mono<Void> assignTicket(String schema, java.util.List<String> agents, long ticketId) {
        return databaseClient.sql(String.format(
                "SELECT assigned_to, COUNT(*) AS cnt FROM %s.tickets WHERE assigned_to IS NOT NULL AND assigned_to != '' AND id != %d GROUP BY assigned_to",
                schema, ticketId))
                .fetch().all()
                .collect(java.util.stream.Collectors.toMap(
                    row -> (String) row.get("assigned_to"),
                    row -> ((Number) row.get("cnt")).longValue()
                ))
                .map(counts -> {
                    long min = agents.stream()
                            .mapToLong(a -> counts.getOrDefault(a, 0L))
                            .min().orElse(0);
                    java.util.List<String> candidates = agents.stream()
                            .filter(a -> counts.getOrDefault(a, 0L) == min)
                            .toList();
                    return candidates.get(java.util.concurrent.ThreadLocalRandom.current().nextInt(candidates.size()));
                })
                .flatMap(agent -> databaseClient.sql(String.format(
                        "UPDATE %s.tickets SET assigned_to = '%s', updated_at = NOW() WHERE id = %d",
                        schema, agent.replace("'", "''"), ticketId))
                        .fetch().rowsUpdated()
                        .doOnSuccess(rows -> log.info("Assigned ticket #{} to {} in schema {}", ticketId, agent, schema))
                        .then());
    }

    private Mono<Void> ensureCoreTables(String schema) {
        return databaseClient.sql(String.format("""
                CREATE TABLE IF NOT EXISTS %s.users (
                    id BIGSERIAL PRIMARY KEY,
                    username VARCHAR(100) NOT NULL UNIQUE,
                    password VARCHAR(255) NOT NULL,
                    email VARCHAR(255),
                    roles VARCHAR(255) NOT NULL DEFAULT 'USER',
                    enabled BOOLEAN DEFAULT TRUE,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )""", schema))
                .fetch().rowsUpdated()
                .then(databaseClient.sql(String.format("""
                        CREATE TABLE IF NOT EXISTS %s.roles (
                            id BIGSERIAL PRIMARY KEY,
                            name VARCHAR(50) NOT NULL UNIQUE,
                            description VARCHAR(255),
                            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                        )""", schema))
                        .fetch().rowsUpdated())
                .then(databaseClient.sql(String.format("""
                        INSERT INTO %s.roles (name, description) VALUES ('SUPER_ADMIN', 'Super Administrator'),
                        ('ADMIN', 'Administrator'), ('USER', 'Regular user'), ('AGENTE', 'Support agent')
                        ON CONFLICT DO NOTHING""", schema))
                        .fetch().rowsUpdated())
                .then(databaseClient.sql(String.format("""
                        CREATE TABLE IF NOT EXISTS %s.tickets (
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
                            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                        )""", schema))
                        .fetch().rowsUpdated())
                .then(databaseClient.sql(String.format("""
                        CREATE TABLE IF NOT EXISTS %s.ticket_tags (
                            id BIGSERIAL PRIMARY KEY,
                            ticket_id BIGINT NOT NULL REFERENCES %s.tickets(id) ON DELETE CASCADE,
                            tag VARCHAR(100) NOT NULL,
                            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                            UNIQUE(ticket_id, tag)
                        )""", schema, schema))
                        .fetch().rowsUpdated())
                .then();
    }

    private Mono<Void> ensureEnabledColumn(String schema) {
        return databaseClient.sql(String.format(
                "ALTER TABLE %s.users ADD COLUMN IF NOT EXISTS enabled BOOLEAN DEFAULT TRUE", schema))
                .fetch()
                .rowsUpdated()
                .then();
    }

    private Mono<Void> fixEnabledValues(String schema) {
        return databaseClient.sql(String.format(
                "UPDATE %s.users SET enabled = TRUE WHERE enabled IS NULL AND password IS NOT NULL AND password != ''", schema))
                .fetch()
                .rowsUpdated()
                .then();
    }

    private Mono<Void> ensureActivationTokenHashColumn(String schema) {
        return databaseClient.sql(String.format(
                "ALTER TABLE %s.users ADD COLUMN IF NOT EXISTS activation_token_hash VARCHAR(64)", schema))
                .fetch()
                .rowsUpdated()
                .then();
    }

    private Mono<Void> ensureProjectTasksTable(String schema) {
        return databaseClient.sql(String.format(
                "CREATE TABLE IF NOT EXISTS %s.project_tasks (" +
                "id UUID PRIMARY KEY, " +
                "title VARCHAR(255) NOT NULL, " +
                "status VARCHAR(20) NOT NULL DEFAULT 'BACKLOG', " +
                "description TEXT, " +
                "tenant_id VARCHAR(100) NOT NULL, " +
                "external_ticket_id VARCHAR(100), " +
                "is_user_story BOOLEAN DEFAULT FALSE, " +
                "created_at TIMESTAMP DEFAULT NOW(), " +
                "updated_at TIMESTAMP DEFAULT NOW())", schema))
                .fetch()
                .rowsUpdated()
                .then();
    }

    private Mono<Void> ensureProjectTasksColumns(String schema) {
        return databaseClient.sql(String.format(
                "ALTER TABLE %s.project_tasks " +
                "ADD COLUMN IF NOT EXISTS project_id VARCHAR(36), " +
                "ADD COLUMN IF NOT EXISTS sprint_id VARCHAR(36), " +
                "ADD COLUMN IF NOT EXISTS parent_task_id VARCHAR(36), " +
                "ADD COLUMN IF NOT EXISTS assignee_id VARCHAR(100), " +
                "ADD COLUMN IF NOT EXISTS reporter_id VARCHAR(100) DEFAULT 'system', " +
                "ADD COLUMN IF NOT EXISTS priority VARCHAR(20) DEFAULT 'MEDIUM', " +
                "ADD COLUMN IF NOT EXISTS task_type VARCHAR(20) DEFAULT 'TASK', " +
                "ADD COLUMN IF NOT EXISTS story_points INTEGER, " +
                "ADD COLUMN IF NOT EXISTS due_date TIMESTAMP, " +
                "ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP, " +
                "ADD COLUMN IF NOT EXISTS labels TEXT DEFAULT '[]'", schema))
                .fetch()
                .rowsUpdated()
                .then();
    }

    private Mono<Void> ensureProjectTasksEstimationColumns(String schema) {
        return databaseClient.sql(String.format(
                "ALTER TABLE %s.project_tasks " +
                "ADD COLUMN IF NOT EXISTS estimation_type VARCHAR(20), " +
                "ADD COLUMN IF NOT EXISTS estimated_hours NUMERIC(8,2)", schema))
                .fetch()
                .rowsUpdated()
                .then();
    }

    private Mono<Void> ensureProjectTasksStartDateColumn(String schema) {
        return databaseClient.sql(String.format(
                "ALTER TABLE %s.project_tasks ADD COLUMN IF NOT EXISTS start_date DATE", schema))
                .fetch()
                .rowsUpdated()
                .then();
    }

    private Mono<Void> ensureTaskTimeEntriesTable(String schema) {
        return databaseClient.sql(String.format(
                "CREATE TABLE IF NOT EXISTS %s.task_time_entries (" +
                "id UUID PRIMARY KEY, " +
                "tenant_id VARCHAR(100) NOT NULL, " +
                "task_id UUID NOT NULL, " +
                "user_id VARCHAR(100) NOT NULL, " +
                "comment TEXT, " +
                "time_spent_minutes INTEGER NOT NULL CHECK (time_spent_minutes > 0), " +
                "created_at TIMESTAMP DEFAULT NOW())", schema))
                .fetch()
                .rowsUpdated()
                .then();
    }

    private Mono<Void> seedProjectTasks(String schema) {
        return databaseClient.sql(String.format(
                "SELECT COUNT(*) AS cnt FROM %s.project_tasks", schema))
                .fetch().one()
                .flatMap(row -> {
                    long count = row.get("cnt") instanceof Number n ? n.longValue() : 0;
                    if (count > 0) {
                        log.info("Project tasks already exist in schema {}, skipping seed", schema);
                        return Mono.empty();
                    }
                    log.info("Seeding project tasks in schema {}", schema);
                    return databaseClient.sql(String.format(
"INSERT INTO %s.project_tasks (id, title, status, description, tenant_id, is_user_story, reporter_id, priority, created_at, updated_at) VALUES " +
"(gen_random_uuid()::text, 'Configurar autenticación OAuth2', 'BACKLOG', 'Implementar login con Google y GitHub', '%s', false, 'system', 'HIGH', NOW(), NOW()), " +
"(gen_random_uuid()::text, 'Diseñar dashboard principal', 'BACKLOG', 'Crear mockups del dashboard de tickets', '%s', true, 'system', 'MEDIUM', NOW(), NOW()), " +
"(gen_random_uuid()::text, 'Implementar API de reportes', 'TODO', 'Endpoint para generar reportes mensuales', '%s', false, 'system', 'MEDIUM', NOW(), NOW()), " +
"(gen_random_uuid()::text, 'Corregir bug en notificaciones', 'QA', 'Los emails duplicados al crear ticket', '%s', false, 'system', 'CRITICAL', NOW(), NOW()), " +
"(gen_random_uuid()::text, 'Refactorizar módulo de usuarios', 'IN_PROGRESS', 'Migrar a la nueva arquitectura hexagonal', '%s', false, 'system', 'LOW', NOW(), NOW()), " +
"(gen_random_uuid()::text, 'Manual de usuario', 'DONE', 'Redactar documentación para usuarios finales', '%s', true, 'system', 'LOW', NOW(), NOW()), " +
"(gen_random_uuid()::text, 'Pruebas de carga', 'DONE', 'Testear con 1000 usuarios concurrentes', '%s', false, 'system', 'HIGH', NOW(), NOW())",
                            schema, extractTenantSlug(schema), extractTenantSlug(schema), extractTenantSlug(schema),
                            extractTenantSlug(schema), extractTenantSlug(schema), extractTenantSlug(schema), extractTenantSlug(schema)))
                            .fetch()
                            .rowsUpdated()
                            .then();
                })
                .onErrorResume(e -> {
                    log.warn("Could not seed project tasks in schema {}: {}", schema, e.getMessage());
                    return Mono.empty();
                });
    }

    private Mono<Void> ensureProjectsTable(String schema) {
        return databaseClient.sql(String.format(
                "CREATE TABLE IF NOT EXISTS %s.projects (" +
                "id UUID PRIMARY KEY, " +
                "tenant_id VARCHAR(100) NOT NULL, " +
                "name VARCHAR(255) NOT NULL, " +
                "description TEXT, " +
                "status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE', " +
                "visibility VARCHAR(20) NOT NULL DEFAULT 'PRIVATE', " +
                "owner_id VARCHAR(100), " +
                "start_date DATE, " +
                "due_date DATE, " +
                "created_at TIMESTAMP DEFAULT NOW(), " +
                "updated_at TIMESTAMP DEFAULT NOW())", schema))
                .fetch()
                .rowsUpdated()
                .then();
    }

    private Mono<Void> ensureSprintsTable(String schema) {
        return databaseClient.sql(String.format(
                "CREATE TABLE IF NOT EXISTS %s.sprints (" +
                "id UUID PRIMARY KEY, " +
                "project_id UUID NOT NULL, " +
                "tenant_id VARCHAR(100) NOT NULL, " +
                "name VARCHAR(255) NOT NULL, " +
                "goal TEXT, " +
                "status VARCHAR(20) NOT NULL DEFAULT 'PLANNING', " +
                "start_date DATE, " +
                "end_date DATE, " +
                "velocity INTEGER, " +
                "created_at TIMESTAMP DEFAULT NOW(), " +
                "updated_at TIMESTAMP DEFAULT NOW())", schema))
                .fetch()
                .rowsUpdated()
                .then();
    }

    private Mono<Void> ensureProjectMembersTable(String schema) {
        return databaseClient.sql(String.format(
                "CREATE TABLE IF NOT EXISTS %s.project_members (" +
                "project_id UUID NOT NULL, " +
                "user_id VARCHAR(100) NOT NULL, " +
                "tenant_id VARCHAR(100) NOT NULL, " +
                "project_role VARCHAR(20) NOT NULL, " +
                "joined_at TIMESTAMP DEFAULT NOW(), " +
                "PRIMARY KEY (project_id, user_id))", schema))
                .fetch()
                .rowsUpdated()
                .then();
    }

    private Mono<Void> ensureTaskAttachmentsTable(String schema) {
        return databaseClient.sql(String.format(
                "CREATE TABLE IF NOT EXISTS %s.task_attachments (" +
                "id UUID PRIMARY KEY, " +
                "tenant_id VARCHAR(100) NOT NULL, " +
                "task_id UUID NOT NULL, " +
                "comment_id UUID, " +
                "uploaded_by VARCHAR(100) NOT NULL, " +
                "file_name VARCHAR(255) NOT NULL, " +
                "original_name VARCHAR(255) NOT NULL, " +
                "mime_type VARCHAR(100) NOT NULL, " +
                "storage_key VARCHAR(500) NOT NULL, " +
                "size_bytes BIGINT NOT NULL, " +
                "uploaded_at TIMESTAMP DEFAULT NOW(), " +
                "deleted_at TIMESTAMP)", schema))
                .fetch()
                .rowsUpdated()
                .then();
    }

    private Mono<Void> fixTaskAttachmentsColumns(String schema) {
        return databaseClient.sql(String.format(
                "ALTER TABLE %s.task_attachments " +
                "ALTER COLUMN id TYPE UUID USING id::uuid, " +
                "ALTER COLUMN task_id TYPE UUID USING task_id::uuid, " +
                "ALTER COLUMN comment_id TYPE UUID USING comment_id::uuid", schema))
                .fetch()
                .rowsUpdated()
                .doOnSuccess(v -> log.info("Fixed task_attachments columns in schema {}", schema))
                .doOnError(e -> log.error("fixTaskAttachmentsColumns FAILED in schema {}: {}", schema, e.getMessage(), e))
                .onErrorResume(e -> {
                    log.warn("Skipping task_attachments columns fix in schema {} (columns may already be correct)", schema);
                    return Mono.empty();
                })
                .then();
    }

    private static String extractTenantSlug(String schema) {
        return schema.startsWith("tenant_") ? schema.substring(7) : schema;
    }
}

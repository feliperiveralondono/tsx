package com.tusistema.project.infrastructure.persistence.adapter;

import com.tusistema.project.application.port.out.ProjectTaskRepositoryPort;
import com.tusistema.project.domain.model.ProjectTask;
import com.tusistema.project.infrastructure.persistence.entity.ProjectTaskEntity;
import com.tusistema.project.infrastructure.persistence.mapper.ProjectTaskMapper;
import com.tusistema.project.infrastructure.persistence.repository.SpringDataProjectTaskRepository;
import org.springframework.data.domain.Pageable;
import org.springframework.data.r2dbc.core.R2dbcEntityTemplate;
import org.springframework.r2dbc.core.DatabaseClient;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Component
public class ProjectTaskRepositoryAdapter implements ProjectTaskRepositoryPort {

    private final SpringDataProjectTaskRepository springRepository;
    private final R2dbcEntityTemplate entityTemplate;
    private final DatabaseClient databaseClient;
    private final ProjectTaskMapper mapper;

    private static final Logger log = LoggerFactory.getLogger(ProjectTaskRepositoryAdapter.class);

    public ProjectTaskRepositoryAdapter(SpringDataProjectTaskRepository springRepository,
                                        R2dbcEntityTemplate entityTemplate,
                                        DatabaseClient databaseClient,
                                        ProjectTaskMapper mapper) {
        this.springRepository = springRepository;
        this.entityTemplate = entityTemplate;
        this.databaseClient = databaseClient;
        this.mapper = mapper;
    }

    @Override
    public Mono<ProjectTask> save(ProjectTask task) {
        return springRepository.findByIdAndTenantIdAndDeletedAtIsNull(task.id(), task.tenantId())
            .flatMap(existing ->
                Mono.just(task)
                    .map(mapper::toEntity)
                    .flatMap(springRepository::save)
                    .map(mapper::toDomain)
            )
            .switchIfEmpty(
                Mono.just(task)
                    .map(mapper::toEntity)
                    .flatMap(entityTemplate::insert)
                    .map(mapper::toDomain)
            );
    }

    @Override
    public Mono<ProjectTask> findByIdAndTenantId(UUID id, String tenantId) {
        return springRepository.findByIdAndTenantIdAndDeletedAtIsNull(id, tenantId)
            .map(mapper::toDomain);
    }

    @Override
    public Flux<ProjectTask> findAllBySprintIdAndTenantId(UUID sprintId, String tenantId) {
        return springRepository.findAllBySprintIdAndTenantIdAndDeletedAtIsNull(sprintId, tenantId)
            .collectList()
            .flatMapMany(entities -> enrichWithTimeTotals(entities))
            .map(mapper::toDomain);
    }

    @Override
    public Flux<ProjectTask> findAllByTenantId(String tenantId) {
        return springRepository.findAllByTenantIdAndDeletedAtIsNull(tenantId)
            .collectList()
            .flatMapMany(entities -> enrichWithTimeTotals(entities))
            .map(mapper::toDomain);
    }

    @Override
    public Flux<ProjectTask> findLooseTasksByTenantId(String tenantId, Pageable pageable) {
        return springRepository.findAllByTenantIdAndProjectIdIsNullAndDeletedAtIsNull(tenantId)
            .collectList()
            .flatMapMany(entities -> enrichWithTimeTotals(entities))
            .map(mapper::toDomain);
    }

    @Override
    public Flux<ProjectTask> findByAssigneeIdAndTenantId(String assigneeId, String tenantId) {
        return springRepository.findAllByAssigneeIdAndTenantIdAndDeletedAtIsNull(assigneeId, tenantId)
            .collectList()
            .flatMapMany(entities -> enrichWithTimeTotals(entities))
            .map(mapper::toDomain);
    }

    private Flux<ProjectTaskEntity> enrichWithTimeTotals(List<ProjectTaskEntity> entities) {
        if (entities.isEmpty()) return Flux.fromIterable(entities);
        List<UUID> taskIds = entities.stream().map(ProjectTaskEntity::getId).toList();
        return databaseClient.sql(
                "SELECT task_id, COALESCE(SUM(time_spent_minutes), 0) AS total " +
                "FROM task_time_entries WHERE task_id IN (:taskIds) GROUP BY task_id"
            )
            .bind("taskIds", taskIds)
            .fetch()
            .all()
            .collectMap(
                row -> (UUID) row.get("task_id"),
                row -> ((Number) row.get("total")).intValue()
            )
            .flatMapMany(timeMap -> {
                for (ProjectTaskEntity entity : entities) {
                    entity.setTotalTimeSpentMinutes(timeMap.getOrDefault(entity.getId(), 0));
                }
                return Flux.fromIterable(entities);
            })
            .onErrorResume(e -> {
                log.warn("Error al enriquecer tareas con tiempo total: {}", e.getMessage());
                return Flux.fromIterable(entities);
            });
    }

    @Override
    public Mono<Long> countByTaskIdAndTenantId(UUID taskId, String tenantId) {
        return springRepository.countByTaskIdAndTenantId(taskId, tenantId);
    }

    @Override
    public Mono<Long> countBySprintIdAndTenantId(UUID sprintId, String tenantId) {
        return springRepository.countBySprintIdAndTenantId(sprintId, tenantId);
    }

    @Override
    public Mono<Void> softDeleteByIdAndTenantId(UUID id, String tenantId) {
        return springRepository.softDeleteByIdAndTenantId(id, tenantId);
    }

    @Override
    public Mono<Void> clearSprintId(UUID taskId, String tenantId) {
        return springRepository.clearSprintId(taskId, tenantId);
    }
}

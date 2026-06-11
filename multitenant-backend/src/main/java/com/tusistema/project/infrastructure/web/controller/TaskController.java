package com.tusistema.project.infrastructure.web.controller;

import com.tusistema.project.application.port.in.AssignTaskUseCase;
import com.tusistema.project.application.port.in.ConvertTicketToUserStoryUseCase;
import com.tusistema.project.application.port.in.CreateTaskUseCase;
import com.tusistema.project.application.port.in.GetMyTasksUseCase;
import com.tusistema.project.application.port.in.LogTimeUseCase;
import com.tusistema.project.application.port.in.MoveTaskToSprintUseCase;
import com.tusistema.project.application.port.in.MoveTaskUseCase;
import com.tusistema.project.application.port.in.RemoveTaskFromSprintUseCase;
import com.tusistema.project.application.port.in.SearchTasksUseCase;
import com.tusistema.project.application.port.out.ProjectTaskRepositoryPort;
import com.tusistema.project.application.port.out.TaskTimeEntryRepositoryPort;
import com.tusistema.project.domain.exception.InsufficientProjectPermissionException;
import com.tusistema.project.domain.exception.InvalidTaskTransitionException;
import com.tusistema.project.domain.exception.TaskNotFoundException;
import com.tusistema.project.domain.exception.TenantModuleDisabledException;
import com.tusistema.project.infrastructure.security.ReactiveTenantContextHolder;
import com.tusistema.project.infrastructure.web.dto.AssignTaskRequest;
import com.tusistema.project.infrastructure.web.dto.ConvertTicketRequest;
import com.tusistema.project.infrastructure.web.dto.CreateTaskRequest;
import com.tusistema.project.infrastructure.web.dto.CreateTimeEntryRequest;
import com.tusistema.project.infrastructure.web.dto.ErrorResponse;
import com.tusistema.project.infrastructure.web.dto.ResponseMapper;
import com.tusistema.project.infrastructure.web.dto.TaskStatusChangeRequest;
import com.tusistema.project.infrastructure.web.dto.UpdateTaskRequest;
import com.tusistema.project.domain.model.enums.TaskStatus;
import com.tusistema.project.domain.model.enums.TaskType;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/tasks")
public class TaskController {

    private final CreateTaskUseCase createTaskUseCase;
    private final MoveTaskUseCase moveTaskUseCase;
    private final AssignTaskUseCase assignTaskUseCase;
    private final MoveTaskToSprintUseCase moveTaskToSprintUseCase;
    private final RemoveTaskFromSprintUseCase removeTaskFromSprintUseCase;
    private final ConvertTicketToUserStoryUseCase convertTicketUseCase;
    private final GetMyTasksUseCase getMyTasksUseCase;
    private final SearchTasksUseCase searchTasksUseCase;
    private final LogTimeUseCase logTimeUseCase;
    private final ProjectTaskRepositoryPort taskRepository;
    private final TaskTimeEntryRepositoryPort timeEntryRepository;
    private final ReactiveTenantContextHolder tenantContextHolder;
    private final ResponseMapper responseMapper;

    public TaskController(CreateTaskUseCase createTaskUseCase,
                          MoveTaskUseCase moveTaskUseCase,
                          AssignTaskUseCase assignTaskUseCase,
                           MoveTaskToSprintUseCase moveTaskToSprintUseCase,
                           RemoveTaskFromSprintUseCase removeTaskFromSprintUseCase,
                           ConvertTicketToUserStoryUseCase convertTicketUseCase,
                          GetMyTasksUseCase getMyTasksUseCase,
                          SearchTasksUseCase searchTasksUseCase,
                          LogTimeUseCase logTimeUseCase,
                          ProjectTaskRepositoryPort taskRepository,
                          TaskTimeEntryRepositoryPort timeEntryRepository,
                          ReactiveTenantContextHolder tenantContextHolder,
                          ResponseMapper responseMapper) {
        this.createTaskUseCase = createTaskUseCase;
        this.moveTaskUseCase = moveTaskUseCase;
        this.assignTaskUseCase = assignTaskUseCase;
        this.moveTaskToSprintUseCase = moveTaskToSprintUseCase;
        this.removeTaskFromSprintUseCase = removeTaskFromSprintUseCase;
        this.convertTicketUseCase = convertTicketUseCase;
        this.getMyTasksUseCase = getMyTasksUseCase;
        this.searchTasksUseCase = searchTasksUseCase;
        this.logTimeUseCase = logTimeUseCase;
        this.taskRepository = taskRepository;
        this.timeEntryRepository = timeEntryRepository;
        this.tenantContextHolder = tenantContextHolder;
        this.responseMapper = responseMapper;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN_EMPRESA','PM','PO','DEVELOPER','AGENTE')")
    @Operation(summary = "Create a new task")
    public Mono<ResponseEntity<Object>> createTask(@Valid @RequestBody CreateTaskRequest dto) {
        var command = new CreateTaskUseCase.CreateTaskCommand(
            dto.projectId(), dto.sprintId(), dto.parentTaskId(),
            dto.title(), dto.description(), dto.priority(),
            dto.taskType(), dto.storyPoints(), dto.estimationType(), dto.estimatedHours(), dto.startDate(), dto.dueDate(),
            dto.labels() != null ? dto.labels() : java.util.List.of()
        );
        return createTaskUseCase.createTask(command)
            .map(responseMapper::toTaskResponse)
            .<ResponseEntity<Object>>map(r -> ResponseEntity.status(HttpStatus.CREATED).body(r))
            .onErrorResume(TenantModuleDisabledException.class, ex ->
                Mono.just(ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "MODULE_DISABLED"))))
            .onErrorResume(InsufficientProjectPermissionException.class, ex ->
                Mono.just(ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "FORBIDDEN", "message", ex.getMessage()))));
    }

    @GetMapping("/{taskId}")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Get task by ID")
    public Mono<ResponseEntity<Object>> getTask(@PathVariable UUID taskId) {
        return tenantContextHolder.getTenantId()
            .flatMap(tenantId -> taskRepository.findByIdAndTenantId(taskId, tenantId))
            .map(responseMapper::toTaskResponse)
            .<ResponseEntity<Object>>map(ResponseEntity::ok)
            .switchIfEmpty(Mono.just(ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "TASK_NOT_FOUND", "message", "Task not found: " + taskId))))
            .onErrorResume(TaskNotFoundException.class, ex ->
                Mono.just(ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", "TASK_NOT_FOUND", "message", ex.getMessage()))));
    }

    @GetMapping("/my")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Get my assigned tasks")
    public Flux<ResponseMapper.TaskResponse> getMyTasks() {
        return getMyTasksUseCase.getMyTasks()
            .map(responseMapper::toTaskResponse);
    }

    @GetMapping("/search")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Search tasks with filters")
    public Flux<ResponseMapper.TaskResponse> searchTasks(
            @RequestParam(required = false) UUID projectId,
            @RequestParam(required = false) UUID sprintId,
            @RequestParam(required = false) TaskStatus status,
            @RequestParam(required = false) String assigneeId,
            @RequestParam(required = false) String priority,
            @RequestParam(required = false) TaskType taskType,
            @RequestParam(required = false) String label) {
        var criteria = new SearchTasksUseCase.TaskSearchCriteria(
            projectId, sprintId, status, assigneeId, priority, taskType, label
        );
        return searchTasksUseCase.search(criteria, Pageable.unpaged())
            .map(responseMapper::toTaskResponse);
    }

    @PatchMapping("/{taskId}/status")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN_EMPRESA','PM','PO','DEVELOPER')")
    @Operation(summary = "Change task status")
    public Mono<ResponseEntity<Object>> moveTask(@PathVariable UUID taskId,
                                                 @Valid @RequestBody TaskStatusChangeRequest dto) {
        return moveTaskUseCase.moveTask(taskId, dto.newStatus())
            .map(responseMapper::toTaskResponse)
            .<ResponseEntity<Object>>map(ResponseEntity::ok)
            .onErrorResume(TaskNotFoundException.class, ex ->
                errorResponse(HttpStatus.NOT_FOUND, "TASK_NOT_FOUND", ex.getMessage()))
            .onErrorResume(InvalidTaskTransitionException.class, ex ->
                errorResponse(HttpStatus.UNPROCESSABLE_ENTITY, "INVALID_TRANSITION", ex.getMessage()))
            .onErrorResume(InsufficientProjectPermissionException.class, ex ->
                errorResponse(HttpStatus.FORBIDDEN, "FORBIDDEN", ex.getMessage()))
            .onErrorResume(TenantModuleDisabledException.class, ex ->
                Mono.just(ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "MODULE_DISABLED"))));
    }

    @PatchMapping("/{taskId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN_EMPRESA','PM','PO','DEVELOPER')")
    @Operation(summary = "Update task fields (title, description, priority, storyPoints, startDate, dueDate, labels)")
    public Mono<ResponseEntity<Object>> updateTask(@PathVariable UUID taskId,
                                                    @Valid @RequestBody UpdateTaskRequest dto) {
        return tenantContextHolder.getTenantId()
            .flatMap(tenantId -> taskRepository.findByIdAndTenantId(taskId, tenantId)
                .switchIfEmpty(Mono.error(new TaskNotFoundException(taskId, tenantId)))
            )
        .map(task -> task.updateFields(dto.title(), dto.description(), dto.priority(),
            dto.storyPoints(), dto.estimationType(), dto.estimatedHours(), dto.startDate(), dto.dueDate(), dto.labels(), dto.clearStartDate(), dto.clearDueDate()))
            .flatMap(taskRepository::save)
            .map(responseMapper::toTaskResponse)
            .<ResponseEntity<Object>>map(ResponseEntity::ok)
            .onErrorResume(TaskNotFoundException.class, ex ->
                errorResponse(HttpStatus.NOT_FOUND, "TASK_NOT_FOUND", ex.getMessage()))
            .onErrorResume(InsufficientProjectPermissionException.class, ex ->
                errorResponse(HttpStatus.FORBIDDEN, "FORBIDDEN", ex.getMessage()));
    }

    @PatchMapping("/{taskId}/assign")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN_EMPRESA','PM','PO')")
    @Operation(summary = "Assign a task to a user")
    public Mono<ResponseEntity<Object>> assignTask(@PathVariable UUID taskId,
                                                   @Valid @RequestBody AssignTaskRequest dto) {
        return assignTaskUseCase.assignTask(taskId, dto.assigneeId())
            .map(responseMapper::toTaskResponse)
            .<ResponseEntity<Object>>map(ResponseEntity::ok)
            .onErrorResume(TaskNotFoundException.class, ex ->
                errorResponse(HttpStatus.NOT_FOUND, "TASK_NOT_FOUND", ex.getMessage()))
            .onErrorResume(InsufficientProjectPermissionException.class, ex ->
                errorResponse(HttpStatus.FORBIDDEN, "FORBIDDEN", ex.getMessage()));
    }

    @PostMapping("/{taskId}/convert-to-story")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN_EMPRESA','PM','PO')")
    @Operation(summary = "Convert a ticket to a user story")
    public Mono<ResponseEntity<Object>> convertTicket(@PathVariable UUID taskId,
                                                      @Valid @RequestBody ConvertTicketRequest dto) {
        var command = new ConvertTicketToUserStoryUseCase.ConvertTicketCommand(
            taskId, dto.externalTicketId(), dto.newTitle(), dto.newDescription()
        );
        return convertTicketUseCase.convertTicket(command)
            .map(responseMapper::toTaskResponse)
            .<ResponseEntity<Object>>map(ResponseEntity::ok)
            .onErrorResume(TaskNotFoundException.class, ex ->
                errorResponse(HttpStatus.NOT_FOUND, "TASK_NOT_FOUND", ex.getMessage()))
            .onErrorResume(IllegalStateException.class, ex ->
                errorResponse(HttpStatus.CONFLICT, "ALREADY_CONVERTED", ex.getMessage()));
    }

    @PostMapping("/{taskId}/move-to-sprint/{sprintId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN_EMPRESA','PM','PO')")
    @Operation(summary = "Move a task to a sprint")
    public Mono<ResponseEntity<Object>> moveToSprint(@PathVariable UUID taskId,
                                                     @PathVariable UUID sprintId) {
        return moveTaskToSprintUseCase.moveTaskToSprint(taskId, sprintId)
            .map(responseMapper::toTaskResponse)
            .<ResponseEntity<Object>>map(ResponseEntity::ok)
            .onErrorResume(TaskNotFoundException.class, ex ->
                errorResponse(HttpStatus.NOT_FOUND, "TASK_NOT_FOUND", ex.getMessage()));
    }

    @PatchMapping("/{taskId}/remove-from-sprint")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN_EMPRESA','PM','PO')")
    @Operation(summary = "Remove a task from its sprint")
    public Mono<ResponseEntity<Object>> removeFromSprint(@PathVariable UUID taskId) {
        return removeTaskFromSprintUseCase.removeTaskFromSprint(taskId)
            .map(responseMapper::toTaskResponse)
            .<ResponseEntity<Object>>map(ResponseEntity::ok)
            .onErrorResume(TaskNotFoundException.class, ex ->
                errorResponse(HttpStatus.NOT_FOUND, "TASK_NOT_FOUND", ex.getMessage()));
    }

    @DeleteMapping("/{taskId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN_EMPRESA','PM','PO')")
    @Operation(summary = "Soft-delete a task")
    public Mono<ResponseEntity<Object>> deleteTask(@PathVariable UUID taskId) {
        return tenantContextHolder.getTenantId()
            .flatMap(tenantId -> taskRepository.softDeleteByIdAndTenantId(taskId, tenantId))
            .then(Mono.just(ResponseEntity.noContent().build()))
            .onErrorResume(TaskNotFoundException.class, ex ->
                Mono.just(ResponseEntity.notFound().build()));
    }

    private Mono<ResponseEntity<Object>> errorResponse(HttpStatus status, String error, String message) {
        return Mono.just(ResponseEntity.status(status)
            .body(new ErrorResponse(error, message, Instant.now(), "")));
    }

    @PostMapping("/{taskId}/time-entries")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN_EMPRESA','PM','PO','DEVELOPER')")
    @Operation(summary = "Log time spent on a task")
    public Mono<ResponseEntity<Object>> logTime(@PathVariable UUID taskId,
                                                 @Valid @RequestBody CreateTimeEntryRequest dto) {
        return tenantContextHolder.getCurrentUserId()
            .flatMap(userId -> {
                var command = new LogTimeUseCase.LogTimeCommand(
                    taskId, userId, dto.timeSpentMinutes(), dto.comment()
                );
                return logTimeUseCase.logTime(command);
            })
            .map(responseMapper::toTimeEntryResponse)
            .<ResponseEntity<Object>>map(r -> ResponseEntity.status(HttpStatus.CREATED).body(r))
            .onErrorResume(TaskNotFoundException.class, ex ->
                errorResponse(HttpStatus.NOT_FOUND, "TASK_NOT_FOUND", ex.getMessage()));
    }

    @GetMapping("/{taskId}/time-entries")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Get time entries for a task")
    public Mono<ResponseEntity<Object>> getTimeEntries(@PathVariable UUID taskId) {
        return tenantContextHolder.getTenantId()
            .flatMapMany(tenantId -> timeEntryRepository.findByTaskIdAndTenantId(taskId, tenantId))
            .map(responseMapper::toTimeEntryResponse)
            .collectList()
            .<ResponseEntity<Object>>map(ResponseEntity::ok)
            .onErrorResume(TaskNotFoundException.class, ex ->
                errorResponse(HttpStatus.NOT_FOUND, "TASK_NOT_FOUND", ex.getMessage()));
    }
}

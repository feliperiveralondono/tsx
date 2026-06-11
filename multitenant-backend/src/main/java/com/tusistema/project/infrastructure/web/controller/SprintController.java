package com.tusistema.project.infrastructure.web.controller;

import com.tusistema.project.application.port.in.ActivateSprintUseCase;
import com.tusistema.project.application.port.in.CompleteSprintUseCase;
import com.tusistema.project.application.port.in.CreateSprintUseCase;
import com.tusistema.project.application.port.in.DeleteSprintUseCase;
import com.tusistema.project.application.port.out.SprintRepositoryPort;
import com.tusistema.project.domain.exception.ActiveSprintAlreadyExistsException;
import com.tusistema.project.domain.exception.InvalidSprintTransitionException;
import com.tusistema.project.domain.exception.SprintHasTasksException;
import com.tusistema.project.domain.exception.SprintNotFoundException;
import com.tusistema.project.domain.exception.TenantContextMissingException;
import com.tusistema.project.infrastructure.security.ReactiveTenantContextHolder;
import com.tusistema.project.infrastructure.web.dto.CompleteSprintRequest;
import com.tusistema.project.infrastructure.web.dto.CreateSprintRequest;
import com.tusistema.project.infrastructure.web.dto.ErrorResponse;
import com.tusistema.project.infrastructure.web.dto.ResponseMapper;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import jakarta.validation.Valid;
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
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.Instant;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/projects/{projectId}/sprints")
public class SprintController {

    private final CreateSprintUseCase createSprintUseCase;
    private final ActivateSprintUseCase activateSprintUseCase;
    private final CompleteSprintUseCase completeSprintUseCase;
    private final DeleteSprintUseCase deleteSprintUseCase;
    private final SprintRepositoryPort sprintRepository;
    private final ReactiveTenantContextHolder tenantContextHolder;
    private final ResponseMapper responseMapper;

    public SprintController(CreateSprintUseCase createSprintUseCase,
                            ActivateSprintUseCase activateSprintUseCase,
                            CompleteSprintUseCase completeSprintUseCase,
                            DeleteSprintUseCase deleteSprintUseCase,
                            SprintRepositoryPort sprintRepository,
                            ReactiveTenantContextHolder tenantContextHolder,
                            ResponseMapper responseMapper) {
        this.createSprintUseCase = createSprintUseCase;
        this.activateSprintUseCase = activateSprintUseCase;
        this.completeSprintUseCase = completeSprintUseCase;
        this.deleteSprintUseCase = deleteSprintUseCase;
        this.sprintRepository = sprintRepository;
        this.tenantContextHolder = tenantContextHolder;
        this.responseMapper = responseMapper;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN_EMPRESA','PM','PO')")
    @Operation(summary = "Create a sprint within a project")
    public Mono<ResponseEntity<Object>> createSprint(@PathVariable UUID projectId,
                                                     @Valid @RequestBody CreateSprintRequest dto) {
        var command = new CreateSprintUseCase.CreateSprintCommand(
            projectId, dto.name(), dto.goal(), dto.startDate(), dto.endDate()
        );
        return createSprintUseCase.createSprint(command)
            .map(responseMapper::toSprintResponse)
            .<ResponseEntity<Object>>map(r -> ResponseEntity.status(HttpStatus.CREATED).body(r))
            .onErrorResume(SprintNotFoundException.class, ex ->
                errorResponse(HttpStatus.NOT_FOUND, "SPRINT_NOT_FOUND", ex.getMessage()));
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "List sprints for a project")
    public Flux<ResponseMapper.SprintResponse> listSprints(@PathVariable UUID projectId) {
        return tenantContextHolder.getTenantId()
            .flatMapMany(tenantId -> sprintRepository.findAllByProjectIdAndTenantId(projectId, tenantId))
            .map(responseMapper::toSprintResponse)
            .onErrorResume(e -> {
                if (e instanceof TenantContextMissingException) {
                    return Flux.error(e);
                }
                return Flux.empty();
            });
    }

    @PatchMapping("/{sprintId}/activate")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN_EMPRESA','PM','PO')")
    @Operation(summary = "Activate a sprint")
    public Mono<ResponseEntity<Object>> activateSprint(@PathVariable UUID sprintId) {
        return activateSprintUseCase.activateSprint(sprintId)
            .map(responseMapper::toSprintResponse)
            .<ResponseEntity<Object>>map(ResponseEntity::ok)
            .onErrorResume(SprintNotFoundException.class, ex ->
                errorResponse(HttpStatus.NOT_FOUND, "SPRINT_NOT_FOUND", ex.getMessage()))
            .onErrorResume(ActiveSprintAlreadyExistsException.class, ex ->
                errorResponse(HttpStatus.CONFLICT, "ACTIVE_SPRINT_EXISTS", ex.getMessage()))
            .onErrorResume(InvalidSprintTransitionException.class, ex ->
                errorResponse(HttpStatus.UNPROCESSABLE_ENTITY, "INVALID_TRANSITION", ex.getMessage()));
    }

    @DeleteMapping("/{sprintId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN_EMPRESA','PM','PO')")
    @Operation(summary = "Delete a sprint (must have no tasks)")
    public Mono<ResponseEntity<Object>> deleteSprint(@PathVariable UUID sprintId) {
        return tenantContextHolder.getTenantId()
            .flatMap(tenantId -> deleteSprintUseCase.deleteSprint(sprintId, tenantId))
            .then(Mono.just(ResponseEntity.noContent().build()))
            .onErrorResume(SprintNotFoundException.class, ex ->
                errorResponse(HttpStatus.NOT_FOUND, "SPRINT_NOT_FOUND", ex.getMessage()))
            .onErrorResume(SprintHasTasksException.class, ex ->
                errorResponse(HttpStatus.CONFLICT, "SPRINT_HAS_TASKS", ex.getMessage()))
            .onErrorResume(TenantContextMissingException.class, ex ->
                errorResponse(HttpStatus.FORBIDDEN, "TENANT_MISSING", ex.getMessage()));
    }

    @PatchMapping("/{sprintId}/complete")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN_EMPRESA','PM','PO')")
    @Operation(summary = "Complete a sprint")
    public Mono<ResponseEntity<Object>> completeSprint(@PathVariable UUID sprintId,
                                                       @Valid @RequestBody(required = false) CompleteSprintRequest dto) {
        var targetSprintId = dto != null ? dto.targetSprintId() : null;
        var command = new CompleteSprintUseCase.CompleteSprintCommand(sprintId, targetSprintId);
        return completeSprintUseCase.completeSprint(command)
            .map(responseMapper::toSprintResponse)
            .<ResponseEntity<Object>>map(ResponseEntity::ok)
            .onErrorResume(SprintNotFoundException.class, ex ->
                errorResponse(HttpStatus.NOT_FOUND, "SPRINT_NOT_FOUND", ex.getMessage()))
            .onErrorResume(InvalidSprintTransitionException.class, ex ->
                errorResponse(HttpStatus.UNPROCESSABLE_ENTITY, "INVALID_TRANSITION", ex.getMessage()));
    }

    private Mono<ResponseEntity<Object>> errorResponse(HttpStatus status, String error, String message) {
        return Mono.just(ResponseEntity.status(status)
            .body(new ErrorResponse(error, message, Instant.now(), "")));
    }
}

package com.tusistema.project.infrastructure.web.controller;

import com.tusistema.model.TenantRecord;
import com.tusistema.project.application.port.in.ArchiveProjectUseCase;
import com.tusistema.project.application.port.in.CreateProjectUseCase;
import com.tusistema.project.application.port.in.InviteMemberUseCase;
import com.tusistema.project.application.port.in.RemoveMemberUseCase;
import com.tusistema.project.application.port.out.ProjectMemberRepositoryPort;
import com.tusistema.project.application.port.out.ProjectRepositoryPort;
import com.tusistema.project.domain.exception.InsufficientProjectPermissionException;
import com.tusistema.project.domain.exception.ProjectNotFoundException;
import com.tusistema.project.domain.exception.TenantContextMissingException;
import com.tusistema.project.domain.exception.TenantModuleDisabledException;
import com.tusistema.project.domain.model.ProjectMember;
import com.tusistema.project.infrastructure.web.dto.ErrorResponse;
import com.tusistema.project.infrastructure.security.ReactiveTenantContextHolder;
import com.tusistema.project.infrastructure.web.dto.CreateProjectRequest;
import com.tusistema.project.infrastructure.web.dto.ErrorResponse;
import com.tusistema.project.infrastructure.web.dto.InviteMemberRequest;
import com.tusistema.project.infrastructure.web.dto.ResponseMapper;
import com.tusistema.service.LegacyTenantService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.r2dbc.core.DatabaseClient;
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
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/projects")
public class ProjectController {

    private final CreateProjectUseCase createProjectUseCase;
    private final ArchiveProjectUseCase archiveProjectUseCase;
    private final InviteMemberUseCase inviteMemberUseCase;
    private final RemoveMemberUseCase removeMemberUseCase;
    private final ProjectRepositoryPort projectRepository;
    private final ProjectMemberRepositoryPort memberRepository;
    private final ReactiveTenantContextHolder tenantContextHolder;
    private final ResponseMapper responseMapper;
    private final DatabaseClient databaseClient;
    private final LegacyTenantService legacyTenantService;

    public ProjectController(CreateProjectUseCase createProjectUseCase,
                             ArchiveProjectUseCase archiveProjectUseCase,
                             InviteMemberUseCase inviteMemberUseCase,
                             RemoveMemberUseCase removeMemberUseCase,
                             ProjectRepositoryPort projectRepository,
                             ProjectMemberRepositoryPort memberRepository,
                             ReactiveTenantContextHolder tenantContextHolder,
                             ResponseMapper responseMapper,
                             DatabaseClient databaseClient,
                             LegacyTenantService legacyTenantService) {
        this.createProjectUseCase = createProjectUseCase;
        this.archiveProjectUseCase = archiveProjectUseCase;
        this.inviteMemberUseCase = inviteMemberUseCase;
        this.removeMemberUseCase = removeMemberUseCase;
        this.projectRepository = projectRepository;
        this.memberRepository = memberRepository;
        this.tenantContextHolder = tenantContextHolder;
        this.responseMapper = responseMapper;
        this.databaseClient = databaseClient;
        this.legacyTenantService = legacyTenantService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN_EMPRESA','PM')")
    @Operation(summary = "Create a new project", responses = {
        @ApiResponse(responseCode = "201", description = "Project created"),
        @ApiResponse(responseCode = "403", description = "MODULE_DISABLED / TENANT_MISSING")
    })
    public Mono<ResponseEntity<Object>> createProject(@Valid @RequestBody CreateProjectRequest dto) {
        var command = new CreateProjectUseCase.CreateProjectCommand(
            dto.name(), dto.description(), dto.visibility(), dto.startDate(), dto.dueDate()
        );
        return createProjectUseCase.createProject(command)
            .map(responseMapper::toProjectResponse)
            .<ResponseEntity<Object>>map(r -> ResponseEntity.status(HttpStatus.CREATED).body(r))
            .onErrorResume(TenantModuleDisabledException.class, ex ->
                Mono.just(ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "MODULE_DISABLED"))))
            .onErrorResume(TenantContextMissingException.class, ex ->
                Mono.just(ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "TENANT_MISSING"))))
            .onErrorResume(InsufficientProjectPermissionException.class, ex ->
                errorResponse(HttpStatus.FORBIDDEN, "FORBIDDEN", ex.getMessage()))
            .onErrorResume(IllegalStateException.class, ex ->
                errorResponse(HttpStatus.CONFLICT, "CONFLICT", ex.getMessage()));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN_EMPRESA','PM','PO','DEVELOPER','AGENTE')")
    @Operation(summary = "List projects for the current tenant")
    public Flux<ResponseMapper.ProjectResponse> listProjects(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        var pageable = PageRequest.of(page, size);
        return tenantContextHolder.getTenantId()
            .flatMapMany(tenantId -> projectRepository.findAllByTenantId(tenantId, pageable))
            .map(responseMapper::toProjectResponse);
    }

    @GetMapping("/{projectId}")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Get project by ID")
    public Mono<ResponseEntity<Object>> getProject(@PathVariable UUID projectId) {
        return tenantContextHolder.getTenantId()
            .flatMap(tenantId -> projectRepository.findByIdAndTenantId(projectId, tenantId))
            .map(responseMapper::toProjectResponse)
            .<ResponseEntity<Object>>map(ResponseEntity::ok)
            .onErrorResume(ProjectNotFoundException.class, ex ->
                errorResponse(HttpStatus.NOT_FOUND, "PROJECT_NOT_FOUND", ex.getMessage()))
            .switchIfEmpty(errorResponse(HttpStatus.NOT_FOUND, "PROJECT_NOT_FOUND", "Project not found"));
    }

    @GetMapping("/{projectId}/members")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "List members of a project")
    public Flux<ResponseMapper.MemberResponse> listMembers(@PathVariable UUID projectId) {
        return tenantContextHolder.getTenantId()
            .flatMapMany(tenantId ->
                legacyTenantService.findBySlug(tenantId)
                    .map(TenantRecord::schema)
                    .defaultIfEmpty("tenant_" + tenantId)
                    .flatMapMany(schema ->
                        memberRepository.findAllByProjectId(projectId)
                            .flatMap(member -> enrichMember(member, schema))
                    )
            );
    }

    private Mono<ResponseMapper.MemberResponse> enrichMember(ProjectMember member, String schema) {
        String userId = member.userId();
        return databaseClient.sql(
                "SELECT COALESCE(nombre, username) AS userName, email AS userEmail FROM " + schema + ".users WHERE LOWER(username) = LOWER(:userId) OR LOWER(email) = LOWER(:userId) ORDER BY CASE WHEN LOWER(username) = LOWER(:userId) THEN 0 ELSE 1 END LIMIT 1")
            .bind("userId", userId)
            .fetch()
            .one()
            .map(row -> {
                String userName = (String) row.get("userName");
                String userEmail = (String) row.get("userEmail");
                if (userName == null) userName = userId;
                if (userEmail == null) userEmail = userId;
                return responseMapper.toMemberResponse(member, userName, userEmail);
            })
            .defaultIfEmpty(responseMapper.toMemberResponse(member, userId, userId))
            .onErrorResume(e -> Mono.just(responseMapper.toMemberResponse(member, userId, userId)));
    }

    @PatchMapping("/{projectId}/archive")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN_EMPRESA','PM')")
    @Operation(summary = "Archive a project")
    public Mono<ResponseEntity<Object>> archiveProject(@PathVariable UUID projectId) {
        return archiveProjectUseCase.archiveProject(projectId)
            .map(responseMapper::toProjectResponse)
            .<ResponseEntity<Object>>map(ResponseEntity::ok)
            .onErrorResume(ProjectNotFoundException.class, ex ->
                errorResponse(HttpStatus.NOT_FOUND, "PROJECT_NOT_FOUND", ex.getMessage()))
            .onErrorResume(InsufficientProjectPermissionException.class, ex ->
                errorResponse(HttpStatus.FORBIDDEN, "FORBIDDEN", ex.getMessage()))
            .onErrorResume(IllegalStateException.class, ex ->
                errorResponse(HttpStatus.CONFLICT, "CONFLICT", ex.getMessage()));
    }

    @PostMapping("/{projectId}/members")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN_EMPRESA','PM')")
    @Operation(summary = "Invite a member to a project")
    public Mono<ResponseEntity<Object>> inviteMember(@PathVariable UUID projectId,
                                                     @Valid @RequestBody InviteMemberRequest dto) {
        var command = new InviteMemberUseCase.InviteMemberCommand(projectId, dto.userId(), dto.role());
        return inviteMemberUseCase.inviteMember(command)
            .map(responseMapper::toMemberResponse)
            .<ResponseEntity<Object>>map(r -> ResponseEntity.status(HttpStatus.CREATED).body(r))
            .onErrorResume(TenantModuleDisabledException.class, ex ->
                Mono.just(ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "MODULE_DISABLED"))))
            .onErrorResume(ProjectNotFoundException.class, ex ->
                errorResponse(HttpStatus.NOT_FOUND, "PROJECT_NOT_FOUND", ex.getMessage()))
            .onErrorResume(InsufficientProjectPermissionException.class, ex ->
                errorResponse(HttpStatus.FORBIDDEN, "FORBIDDEN", ex.getMessage()))
            .onErrorResume(IllegalStateException.class, ex ->
                errorResponse(HttpStatus.CONFLICT, "CONFLICT", ex.getMessage()))
            .onErrorResume(TenantContextMissingException.class, ex ->
                errorResponse(HttpStatus.FORBIDDEN, "TENANT_MISSING", ex.getMessage()));
    }

    @DeleteMapping("/{projectId}/members/{userId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN_EMPRESA','PM')")
    @Operation(summary = "Remove a member from a project")
    public Mono<ResponseEntity<Void>> removeMember(@PathVariable UUID projectId,
                                                   @PathVariable String userId) {
        return removeMemberUseCase.removeMember(projectId, userId)
            .then(Mono.just(ResponseEntity.noContent().build()));
    }

    @DeleteMapping("/{projectId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN_EMPRESA','PM')")
    @Operation(summary = "Delete a project (soft-delete)")
    public Mono<ResponseEntity<Void>> deleteProject(@PathVariable UUID projectId) {
        return tenantContextHolder.getTenantId()
            .flatMap(tenantId -> projectRepository.deleteByIdAndTenantId(projectId, tenantId))
            .then(Mono.just(ResponseEntity.noContent().build()));
    }

    private Mono<ResponseEntity<Object>> errorResponse(HttpStatus status, String error, String message) {
        return Mono.just(ResponseEntity.status(status)
            .body(new ErrorResponse(error, message, Instant.now(), "")));
    }
}

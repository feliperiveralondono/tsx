package com.tusistema.project.infrastructure.web.exception;

import com.tusistema.project.domain.exception.ActiveSprintAlreadyExistsException;
import com.tusistema.project.domain.exception.AttachmentLimitExceededException;
import com.tusistema.project.domain.exception.InsufficientProjectPermissionException;
import com.tusistema.project.domain.exception.InvalidMimeTypeException;
import com.tusistema.project.domain.exception.InvalidSprintTransitionException;
import com.tusistema.project.domain.exception.InvalidTaskTransitionException;
import com.tusistema.project.domain.exception.ProjectNotFoundException;
import com.tusistema.project.domain.exception.SprintHasTasksException;
import com.tusistema.project.domain.exception.SprintNotFoundException;
import com.tusistema.project.domain.exception.TaskNotFoundException;
import com.tusistema.project.domain.exception.TenantContextMissingException;
import com.tusistema.project.domain.exception.TenantModuleDisabledException;
import com.tusistema.project.infrastructure.web.dto.ErrorResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.bind.support.WebExchangeBindException;
import reactor.core.publisher.Mono;

import java.time.Instant;
import java.util.Map;
import java.util.stream.Collectors;

@RestControllerAdvice(basePackages = "com.tusistema.project")
public class GlobalExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(TaskNotFoundException.class)
    public Mono<ResponseEntity<ErrorResponse>> handleTaskNotFound(TaskNotFoundException ex) {
        return Mono.just(buildResponse(HttpStatus.NOT_FOUND, "TASK_NOT_FOUND", ex.getMessage()));
    }

    @ExceptionHandler(SprintNotFoundException.class)
    public Mono<ResponseEntity<ErrorResponse>> handleSprintNotFound(SprintNotFoundException ex) {
        return Mono.just(buildResponse(HttpStatus.NOT_FOUND, "SPRINT_NOT_FOUND", ex.getMessage()));
    }

    @ExceptionHandler(ProjectNotFoundException.class)
    public Mono<ResponseEntity<ErrorResponse>> handleProjectNotFound(ProjectNotFoundException ex) {
        return Mono.just(buildResponse(HttpStatus.NOT_FOUND, "PROJECT_NOT_FOUND", ex.getMessage()));
    }

    @ExceptionHandler(TenantModuleDisabledException.class)
    public Mono<ResponseEntity<Map<String, String>>> handleModuleDisabled(TenantModuleDisabledException ex) {
        return Mono.just(ResponseEntity.status(HttpStatus.FORBIDDEN)
            .body(Map.of("error", "MODULE_DISABLED")));
    }

    @ExceptionHandler(TenantContextMissingException.class)
    public Mono<ResponseEntity<Map<String, String>>> handleTenantMissing(TenantContextMissingException ex) {
        return Mono.just(ResponseEntity.status(HttpStatus.FORBIDDEN)
            .body(Map.of("error", "TENANT_MISSING")));
    }

    @ExceptionHandler(InsufficientProjectPermissionException.class)
    public Mono<ResponseEntity<ErrorResponse>> handlePermissionDenied(InsufficientProjectPermissionException ex) {
        return Mono.just(buildResponse(HttpStatus.FORBIDDEN, "FORBIDDEN", ex.getMessage()));
    }

    @ExceptionHandler(InvalidTaskTransitionException.class)
    public Mono<ResponseEntity<ErrorResponse>> handleInvalidTaskTransition(InvalidTaskTransitionException ex) {
        return Mono.just(buildResponse(HttpStatus.UNPROCESSABLE_ENTITY, "INVALID_TRANSITION", ex.getMessage()));
    }

    @ExceptionHandler(InvalidSprintTransitionException.class)
    public Mono<ResponseEntity<ErrorResponse>> handleInvalidSprintTransition(InvalidSprintTransitionException ex) {
        return Mono.just(buildResponse(HttpStatus.UNPROCESSABLE_ENTITY, "INVALID_TRANSITION", ex.getMessage()));
    }

    @ExceptionHandler(ActiveSprintAlreadyExistsException.class)
    public Mono<ResponseEntity<ErrorResponse>> handleActiveSprintExists(ActiveSprintAlreadyExistsException ex) {
        return Mono.just(buildResponse(HttpStatus.CONFLICT, "ACTIVE_SPRINT_EXISTS", ex.getMessage()));
    }

    @ExceptionHandler(SprintHasTasksException.class)
    public Mono<ResponseEntity<ErrorResponse>> handleSprintHasTasks(SprintHasTasksException ex) {
        return Mono.just(buildResponse(HttpStatus.CONFLICT, "SPRINT_HAS_TASKS", ex.getMessage()));
    }

    @ExceptionHandler(AttachmentLimitExceededException.class)
    public Mono<ResponseEntity<ErrorResponse>> handleAttachmentLimit(AttachmentLimitExceededException ex) {
        return Mono.just(buildResponse(HttpStatus.CONFLICT, "ATTACHMENT_LIMIT", ex.getMessage()));
    }

    @ExceptionHandler(InvalidMimeTypeException.class)
    public Mono<ResponseEntity<ErrorResponse>> handleInvalidMime(InvalidMimeTypeException ex) {
        return Mono.just(buildResponse(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "INVALID_MIME", ex.getMessage()));
    }

    @ExceptionHandler(AccessDeniedException.class)
    public Mono<ResponseEntity<ErrorResponse>> handleAccessDenied(AccessDeniedException ex) {
        return Mono.just(buildResponse(HttpStatus.FORBIDDEN, "FORBIDDEN", "Acceso denegado"));
    }

    @ExceptionHandler(WebExchangeBindException.class)
    public Mono<ResponseEntity<ErrorResponse>> handleValidation(WebExchangeBindException ex) {
        var details = ex.getBindingResult().getFieldErrors().stream()
            .collect(Collectors.toMap(
                fe -> fe.getField(),
                fe -> fe.getDefaultMessage() != null ? fe.getDefaultMessage() : "Invalid value",
                (a, b) -> a
            ));
        var message = "Validation failed: " + details;
        return Mono.just(buildResponse(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", message));
    }

    @ExceptionHandler(Exception.class)
    public Mono<ResponseEntity<ErrorResponse>> handleGeneric(Exception ex) {
        log.error("Unhandled exception", ex);
        return Mono.just(buildResponse(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR", "An unexpected error occurred"));
    }

    private ResponseEntity<ErrorResponse> buildResponse(HttpStatus status, String error, String message) {
        return ResponseEntity.status(status)
            .body(new ErrorResponse(error, message, Instant.now(), ""));
    }
}

package com.tusistema.project.infrastructure.web.controller;

import com.tusistema.project.application.port.in.DeleteAttachmentUseCase;
import com.tusistema.project.application.port.in.GenerateAttachmentUrlUseCase;
import com.tusistema.project.application.port.in.UploadAttachmentUseCase;
import com.tusistema.project.application.port.out.TaskAttachmentRepositoryPort;
import com.tusistema.project.domain.exception.AttachmentLimitExceededException;
import com.tusistema.project.domain.exception.InvalidMimeTypeException;
import com.tusistema.project.infrastructure.web.dto.ErrorResponse;
import com.tusistema.project.infrastructure.web.dto.ResponseMapper;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.codec.multipart.FilePart;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/tasks/{taskId}/attachments")
public class AttachmentController {

    private static final long MAX_FILE_SIZE = 26_214_400;

    private final UploadAttachmentUseCase uploadAttachmentUseCase;
    private final GenerateAttachmentUrlUseCase generateAttachmentUrlUseCase;
    private final DeleteAttachmentUseCase deleteAttachmentUseCase;
    private final TaskAttachmentRepositoryPort attachmentRepository;
    private final ResponseMapper responseMapper;

    public AttachmentController(UploadAttachmentUseCase uploadAttachmentUseCase,
                                GenerateAttachmentUrlUseCase generateAttachmentUrlUseCase,
                                DeleteAttachmentUseCase deleteAttachmentUseCase,
                                TaskAttachmentRepositoryPort attachmentRepository,
                                ResponseMapper responseMapper) {
        this.uploadAttachmentUseCase = uploadAttachmentUseCase;
        this.generateAttachmentUrlUseCase = generateAttachmentUrlUseCase;
        this.deleteAttachmentUseCase = deleteAttachmentUseCase;
        this.attachmentRepository = attachmentRepository;
        this.responseMapper = responseMapper;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','ADMIN_EMPRESA','PM','PO','DEVELOPER','AGENTE')")
    @Operation(summary = "Upload an attachment to a task")
    public Mono<ResponseEntity<Object>> uploadAttachment(
            @PathVariable UUID taskId,
            @RequestPart("file") FilePart filePart) {

        String contentType = filePart.headers().getContentType() != null
            ? filePart.headers().getContentType().toString()
            : "application/octet-stream";

        long contentLength = Math.max(0, filePart.headers().getContentLength());
        if (contentLength > MAX_FILE_SIZE) {
            return errorResponse(HttpStatus.PAYLOAD_TOO_LARGE, "FILE_TOO_LARGE", "File exceeds 25MB limit");
        }

        var command = new UploadAttachmentUseCase.UploadAttachmentCommand(
            taskId, filePart.filename(), contentType, contentLength, filePart.content()
        );

        return uploadAttachmentUseCase.upload(command)
            .flatMap(attachment ->
                generateAttachmentUrlUseCase.generateUrl(attachment.id())
                    .map(url -> responseMapper.toAttachmentResponse(attachment, url))
                    .defaultIfEmpty(responseMapper.toAttachmentResponse(attachment))
            )
            .<ResponseEntity<Object>>map(r -> ResponseEntity.status(HttpStatus.CREATED).body(r))
            .onErrorResume(AttachmentLimitExceededException.class, ex ->
                errorResponse(HttpStatus.CONFLICT, "ATTACHMENT_LIMIT", ex.getMessage()))
            .onErrorResume(InvalidMimeTypeException.class, ex ->
                errorResponse(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "INVALID_MIME", ex.getMessage()))
            .onErrorResume(IllegalStateException.class, ex ->
                errorResponse(HttpStatus.PAYLOAD_TOO_LARGE, "FILE_TOO_LARGE", ex.getMessage()));
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "List attachments for a task")
    public Flux<ResponseMapper.AttachmentResponse> listAttachments(@PathVariable UUID taskId) {
        return attachmentRepository.findActiveByTaskId(taskId)
            .map(responseMapper::toAttachmentResponse);
    }

    @GetMapping("/{attachmentId}/url")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Generate a pre-signed download URL for an attachment")
    public Mono<ResponseEntity<Object>> generateUrl(@PathVariable UUID attachmentId) {
        return generateAttachmentUrlUseCase.generateUrl(attachmentId)
            .<ResponseEntity<Object>>map(url ->
                ResponseEntity.ok(Map.of("url", url, "expiresIn", "3600")))
            .onErrorResume(IllegalStateException.class, ex ->
                errorResponse(HttpStatus.NOT_FOUND, "ATTACHMENT_NOT_FOUND", ex.getMessage()));
    }

    @DeleteMapping("/{attachmentId}")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Delete an attachment (soft-delete)")
    public Mono<ResponseEntity<Void>> deleteAttachment(@PathVariable UUID attachmentId) {
        return deleteAttachmentUseCase.deleteAttachment(attachmentId)
            .then(Mono.just(ResponseEntity.noContent().build()));
    }

    private Mono<ResponseEntity<Object>> errorResponse(HttpStatus status, String error, String message) {
        return Mono.just(ResponseEntity.status(status)
            .body(new ErrorResponse(error, message, Instant.now(), "")));
    }
}

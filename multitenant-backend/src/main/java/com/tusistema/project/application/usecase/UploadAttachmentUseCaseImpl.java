package com.tusistema.project.application.usecase;

import com.tusistema.project.application.port.in.UploadAttachmentUseCase;
import com.tusistema.project.application.port.out.FileStoragePort;
import com.tusistema.project.application.port.out.TaskAttachmentRepositoryPort;
import com.tusistema.project.application.port.out.TenantStoragePort;
import com.tusistema.project.application.port.out.TenantSubscriptionPort;
import com.tusistema.project.application.port.out.TenantUserValidationPort;
import com.tusistema.project.domain.exception.AttachmentLimitExceededException;
import com.tusistema.project.domain.exception.InsufficientProjectPermissionException;
import com.tusistema.project.domain.exception.InvalidMimeTypeException;
import com.tusistema.project.domain.exception.StorageQuotaExceededException;
import com.tusistema.project.domain.exception.TenantContextMissingException;
import com.tusistema.project.domain.exception.TenantModuleDisabledException;
import com.tusistema.project.domain.model.TaskAttachment;
import com.tusistema.project.domain.policy.ProjectPermissionPolicy;
import com.tusistema.project.infrastructure.security.ReactiveTenantContextHolder;
import org.apache.tika.Tika;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.core.io.buffer.DataBufferUtils;
import org.springframework.core.io.buffer.DefaultDataBufferFactory;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.Instant;
import java.util.Set;
import java.util.UUID;

@Service
public class UploadAttachmentUseCaseImpl implements UploadAttachmentUseCase {

    private static final Set<String> ALLOWED_MIME_TYPES = Set.of(
        "application/pdf",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "image/png",
        "image/jpeg",
        "image/webp",
        "image/gif"
    );

    private static final int MAGIC_BYTES_LIMIT = 8192;

    private final ReactiveTenantContextHolder tenantContextHolder;
    private final TenantSubscriptionPort subscriptionPort;
    private final TenantUserValidationPort userValidationPort;
    private final TaskAttachmentRepositoryPort attachmentRepository;
    private final FileStoragePort fileStorage;
    private final TenantStoragePort tenantStorage;
    private final Tika tika;

    private static final long MAX_SIZE_BYTES = 26_214_400;
    private static final int MAX_ATTACHMENTS = 10;

    public UploadAttachmentUseCaseImpl(ReactiveTenantContextHolder tenantContextHolder,
                                       TenantSubscriptionPort subscriptionPort,
                                       TenantUserValidationPort userValidationPort,
                                       TaskAttachmentRepositoryPort attachmentRepository,
                                       FileStoragePort fileStorage,
                                       TenantStoragePort tenantStorage) {
        this.tenantContextHolder = tenantContextHolder;
        this.subscriptionPort = subscriptionPort;
        this.userValidationPort = userValidationPort;
        this.attachmentRepository = attachmentRepository;
        this.fileStorage = fileStorage;
        this.tenantStorage = tenantStorage;
        this.tika = new Tika();
    }

    @Override
    public Mono<TaskAttachment> upload(UploadAttachmentCommand command) {
        if (command.sizeBytes() > MAX_SIZE_BYTES) {
            return Mono.error(new IllegalStateException("Archivo supera el límite de 25 MB"));
        }
        return DataBufferUtils.join(command.content())
            .flatMap(buffer -> {
                var bytes = new byte[buffer.readableByteCount()];
                buffer.read(bytes);
                DataBufferUtils.release(buffer);
                return doUpload(command, bytes);
            });
    }

    private Mono<TaskAttachment> doUpload(UploadAttachmentCommand command, byte[] fileBytes) {
        return tenantContextHolder.getTenantId()
            .flatMap(tenantId ->
                tenantContextHolder.getCurrentUserId()
                    .flatMap(userId ->
                        subscriptionPort.isProjectModuleEnabled(tenantId)
                            .flatMap(enabled -> {
                                if (!enabled) {
                                    return Mono.error(new TenantModuleDisabledException(tenantId));
                                }
                                return userValidationPort.getGlobalRoleByUserId(userId, tenantId)
                                    .flatMap(globalRole -> {
                                        if (!ProjectPermissionPolicy.canUploadAttachment(globalRole)) {
                                            return Mono.error(new InsufficientProjectPermissionException(userId, "upload attachment"));
                                        }
                                        if (!isValidMimeType(fileBytes, command.declaredMimeType())) {
                                            return Mono.error(new InvalidMimeTypeException(command.declaredMimeType()));
                                        }
                                        return attachmentRepository.countActiveByTaskId(command.taskId())
                                            .flatMap(count -> {
                                                if (count >= MAX_ATTACHMENTS) {
                                                    return Mono.error(new AttachmentLimitExceededException(command.taskId(), MAX_ATTACHMENTS));
                                                }
                                                return tenantStorage.getStorageQuotaBytes(tenantId)
                                                    .flatMap(quota -> tenantStorage.getStorageUsedBytes(tenantId)
                                                        .flatMap(used -> {
                                                            if (used + command.sizeBytes() > quota) {
                                                                return Mono.error(new StorageQuotaExceededException(tenantId, quota));
                                                            }
                                                            String ext = extractExtension(command.originalFileName());
                                                            String fileName = UUID.randomUUID().toString() + (ext != null ? "." + ext : "");
                                                            Flux<DataBuffer> content = Flux.just(
                                                                new DefaultDataBufferFactory().wrap(fileBytes)
                                                            );
                                                            return fileStorage.upload(tenantId, command.taskId(), fileName,
                                                                    content, command.declaredMimeType(), command.sizeBytes())
                                                                .flatMap(storageKey -> tenantStorage.addStorageBytes(tenantId, command.sizeBytes())
                                                                    .then(Mono.defer(() -> {
                                                                        var now = Instant.now();
                                                                        var attachment = new TaskAttachment(
                                                                            UUID.randomUUID(),
                                                                            tenantId,
                                                                            command.taskId(),
                                                                            null,
                                                                            userId,
                                                                            fileName,
                                                                            command.originalFileName(),
                                                                            command.declaredMimeType(),
                                                                            storageKey,
                                                                            command.sizeBytes(),
                                                                            now,
                                                                            null
                                                                        );
                                                                        return attachmentRepository.save(attachment);
                                                                    })));
                                                        }));
                                            });
                                    });
                            })
                    )
            )
            .switchIfEmpty(Mono.error(new TenantContextMissingException()));
    }

    private boolean isValidMimeType(byte[] bytes, String declaredMimeType) {
        int len = Math.min(bytes.length, MAGIC_BYTES_LIMIT);
        var magic = new byte[len];
        System.arraycopy(bytes, 0, magic, 0, len);
        String detected = tika.detect(magic);
        return ALLOWED_MIME_TYPES.contains(detected) && detected.equals(declaredMimeType);
    }

    private static String extractExtension(String fileName) {
        if (fileName == null) return null;
        int dot = fileName.lastIndexOf('.');
        return dot > 0 ? fileName.substring(dot + 1) : null;
    }
}

package com.tusistema.project.application.usecase;

import com.tusistema.project.application.port.in.DeleteAttachmentUseCase;
import com.tusistema.project.application.port.out.FileStoragePort;
import com.tusistema.project.application.port.out.ProjectMemberRepositoryPort;
import com.tusistema.project.application.port.out.ProjectTaskRepositoryPort;
import com.tusistema.project.application.port.out.TaskAttachmentRepositoryPort;
import com.tusistema.project.application.port.out.TenantStoragePort;
import com.tusistema.project.application.port.out.TenantSubscriptionPort;
import com.tusistema.project.application.port.out.TenantUserValidationPort;
import com.tusistema.project.domain.exception.InsufficientProjectPermissionException;
import com.tusistema.project.domain.exception.TenantContextMissingException;
import com.tusistema.project.domain.policy.ProjectPermissionPolicy;
import com.tusistema.project.infrastructure.security.ReactiveTenantContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import reactor.core.publisher.Mono;

import java.util.UUID;

@Service
public class DeleteAttachmentUseCaseImpl implements DeleteAttachmentUseCase {

    private final ReactiveTenantContextHolder tenantContextHolder;
    private final TenantSubscriptionPort subscriptionPort;
    private final TenantUserValidationPort userValidationPort;
    private final ProjectTaskRepositoryPort taskRepository;
    private final ProjectMemberRepositoryPort memberRepository;
    private final TaskAttachmentRepositoryPort attachmentRepository;
    private final FileStoragePort fileStorage;
    private final TenantStoragePort tenantStorage;

    public DeleteAttachmentUseCaseImpl(ReactiveTenantContextHolder tenantContextHolder,
                                        TenantSubscriptionPort subscriptionPort,
                                        TenantUserValidationPort userValidationPort,
                                        ProjectTaskRepositoryPort taskRepository,
                                        ProjectMemberRepositoryPort memberRepository,
                                        TaskAttachmentRepositoryPort attachmentRepository,
                                        FileStoragePort fileStorage,
                                        TenantStoragePort tenantStorage) {
        this.tenantContextHolder = tenantContextHolder;
        this.subscriptionPort = subscriptionPort;
        this.userValidationPort = userValidationPort;
        this.taskRepository = taskRepository;
        this.memberRepository = memberRepository;
        this.attachmentRepository = attachmentRepository;
        this.fileStorage = fileStorage;
        this.tenantStorage = tenantStorage;
    }

    @Override
    @Transactional
    public Mono<Void> deleteAttachment(UUID attachmentId) {
        return tenantContextHolder.getTenantId()
            .flatMap(tenantId ->
                tenantContextHolder.getCurrentUserId()
                    .flatMap(userId ->
                        subscriptionPort.isProjectModuleEnabled(tenantId)
                            .flatMap(enabled -> {
                                if (!enabled) {
                                    return Mono.error(new com.tusistema.project.domain.exception.TenantModuleDisabledException(tenantId));
                                }
                                return attachmentRepository.findByIdAndTenantId(attachmentId, tenantId)
                                    .switchIfEmpty(Mono.error(new IllegalStateException("Adjunto no encontrado")))
                                    .flatMap(attachment ->
                                        userValidationPort.getGlobalRoleByUserId(userId, tenantId)
                                            .flatMap(globalRole -> {
                                                Mono<com.tusistema.project.domain.model.enums.ProjectRole> roleMono;
                                                if (attachment.taskId() != null) {
                                                    roleMono = findProjectId(attachment.taskId(), tenantId)
                                                        .flatMap(projectId ->
                                                            memberRepository.findByProjectIdAndUserId(projectId, userId)
                                                                .map(m -> m.projectRole())
                                                                .defaultIfEmpty(com.tusistema.project.domain.model.enums.ProjectRole.VIEWER)
                                                        );
                                                } else {
                                                    roleMono = Mono.just(com.tusistema.project.domain.model.enums.ProjectRole.VIEWER);
                                                }
                                                return roleMono.flatMap(projectRole -> {
                                                    if (!ProjectPermissionPolicy.canDeleteAttachment(globalRole, projectRole, userId, attachment.uploadedBy())) {
                                                        return Mono.error(new InsufficientProjectPermissionException(userId, "delete attachment"));
                                                    }
                                                    return attachmentRepository.softDelete(attachmentId, tenantId)
                                                        .then(fileStorage.delete(attachment.storageKey()))
                                                        .then(tenantStorage.subtractStorageBytes(tenantId, attachment.sizeBytes()));
                                                });
                                            })
                                    );
                            })
                    )
            )
            .switchIfEmpty(Mono.error(new TenantContextMissingException()));
    }

    private Mono<UUID> findProjectId(UUID taskId, String tenantId) {
        return taskRepository.findByIdAndTenantId(taskId, tenantId)
            .map(task -> task.projectId())
            .switchIfEmpty(Mono.error(new com.tusistema.project.domain.exception.TaskNotFoundException(taskId, tenantId)));
    }
}

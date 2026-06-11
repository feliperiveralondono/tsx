package com.tusistema.project.application.usecase;

import com.tusistema.project.application.port.in.GenerateAttachmentUrlUseCase;
import com.tusistema.project.application.port.out.FileStoragePort;
import com.tusistema.project.application.port.out.TaskAttachmentRepositoryPort;
import com.tusistema.project.application.port.out.TenantSubscriptionPort;
import com.tusistema.project.domain.exception.TenantContextMissingException;
import com.tusistema.project.infrastructure.security.ReactiveTenantContextHolder;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.time.Duration;
import java.util.UUID;

@Service
public class GenerateAttachmentUrlUseCaseImpl implements GenerateAttachmentUrlUseCase {

    private final ReactiveTenantContextHolder tenantContextHolder;
    private final TaskAttachmentRepositoryPort attachmentRepository;
    private final FileStoragePort fileStorage;

    public GenerateAttachmentUrlUseCaseImpl(ReactiveTenantContextHolder tenantContextHolder,
                                            TaskAttachmentRepositoryPort attachmentRepository,
                                            FileStoragePort fileStorage) {
        this.tenantContextHolder = tenantContextHolder;
        this.attachmentRepository = attachmentRepository;
        this.fileStorage = fileStorage;
    }

    @Override
    public Mono<String> generateUrl(UUID attachmentId) {
        return tenantContextHolder.getTenantId()
            .flatMap(tenantId ->
                attachmentRepository.findByIdAndTenantId(attachmentId, tenantId)
                    .switchIfEmpty(Mono.error(new IllegalStateException("Adjunto no encontrado")))
                    .flatMap(attachment -> {
                        if (attachment.isDeleted()) {
                            return Mono.error(new IllegalStateException("Adjunto eliminado"));
                        }
                        return fileStorage.generatePresignedUrl(attachment.storageKey(), Duration.ofHours(1));
                    })
            )
            .switchIfEmpty(Mono.error(new TenantContextMissingException()));
    }
}

package com.tusistema.project.domain.exception;

import java.util.UUID;

public class AttachmentLimitExceededException extends RuntimeException {

    public AttachmentLimitExceededException(UUID taskId, int maxAllowed) {
        super("Task " + taskId + " has reached the maximum of " + maxAllowed + " attachments");
    }
}

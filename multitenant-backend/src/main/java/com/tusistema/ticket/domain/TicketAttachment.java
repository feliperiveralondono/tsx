package com.tusistema.ticket.domain;

import com.fasterxml.jackson.annotation.JsonAutoDetect;
import java.time.OffsetDateTime;

@JsonAutoDetect(fieldVisibility = JsonAutoDetect.Visibility.ANY)
public class TicketAttachment {

    private final Long id;
    private final Long ticketId;
    private final String fileName;
    private final String filePath;
    private final String mimeType;
    private final Long fileSize;
    private final String createdBy;
    private final OffsetDateTime createdAt;

    public TicketAttachment(Long id, Long ticketId, String fileName, String filePath,
                            String mimeType, Long fileSize, String createdBy,
                            OffsetDateTime createdAt) {
        this.id = id;
        this.ticketId = ticketId;
        this.fileName = fileName;
        this.filePath = filePath;
        this.mimeType = mimeType;
        this.fileSize = fileSize;
        this.createdBy = createdBy;
        this.createdAt = createdAt;
    }

    public Long id() { return id; }
    public Long ticketId() { return ticketId; }
    public String fileName() { return fileName; }
    public String filePath() { return filePath; }
    public String mimeType() { return mimeType; }
    public Long fileSize() { return fileSize; }
    public String createdBy() { return createdBy; }
    public OffsetDateTime createdAt() { return createdAt; }
}

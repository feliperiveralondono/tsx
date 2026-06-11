package com.tusistema.project.infrastructure.persistence.entity;

import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Column;
import org.springframework.data.relational.core.mapping.Table;

import java.time.LocalDateTime;
import java.util.UUID;

@Table("project_members")
public class ProjectMemberEntity {

    @Id
    private String id;

    @Column("project_id")
    private UUID projectId;

    @Column("user_id")
    private String userId;

    @Column("tenant_id")
    private String tenantId;

    @Column("project_role")
    private String projectRole;

    @Column("joined_at")
    private LocalDateTime joinedAt;

    public ProjectMemberEntity() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public UUID getProjectId() { return projectId; }
    public void setProjectId(UUID projectId) { this.projectId = projectId; }
    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }
    public String getTenantId() { return tenantId; }
    public void setTenantId(String tenantId) { this.tenantId = tenantId; }
    public String getProjectRole() { return projectRole; }
    public void setProjectRole(String projectRole) { this.projectRole = projectRole; }
    public LocalDateTime getJoinedAt() { return joinedAt; }
    public void setJoinedAt(LocalDateTime joinedAt) { this.joinedAt = joinedAt; }
}

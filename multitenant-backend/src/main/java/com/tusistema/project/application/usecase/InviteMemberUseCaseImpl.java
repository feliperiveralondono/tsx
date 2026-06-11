package com.tusistema.project.application.usecase;

import com.tusistema.model.TenantRecord;
import com.tusistema.project.application.port.in.InviteMemberUseCase;
import com.tusistema.project.application.port.out.ProjectMemberRepositoryPort;
import com.tusistema.project.application.port.out.ProjectRepositoryPort;
import com.tusistema.project.application.port.out.TenantSubscriptionPort;
import com.tusistema.project.application.port.out.TenantUserValidationPort;
import com.tusistema.project.domain.exception.InsufficientProjectPermissionException;
import com.tusistema.project.domain.exception.TenantContextMissingException;
import com.tusistema.project.domain.exception.TenantModuleDisabledException;
import com.tusistema.project.domain.model.ProjectMember;
import com.tusistema.project.domain.model.enums.GlobalRole;
import com.tusistema.project.domain.policy.ProjectPermissionPolicy;
import com.tusistema.project.infrastructure.security.ReactiveTenantContextHolder;
import com.tusistema.service.LegacyTenantService;
import com.tusistema.user.NotificationService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

import java.time.Instant;
import java.util.Optional;

@Service
public class InviteMemberUseCaseImpl implements InviteMemberUseCase {

    private final ReactiveTenantContextHolder tenantContextHolder;
    private final TenantSubscriptionPort subscriptionPort;
    private final TenantUserValidationPort userValidationPort;
    private final ProjectMemberRepositoryPort memberRepository;
    private final ProjectRepositoryPort projectRepository;
    private final NotificationService notificationService;
    private final DatabaseClient databaseClient;
    private final LegacyTenantService legacyTenantService;
    private final String baseUrl;

    public InviteMemberUseCaseImpl(ReactiveTenantContextHolder tenantContextHolder,
                                    TenantSubscriptionPort subscriptionPort,
                                    TenantUserValidationPort userValidationPort,
                                    ProjectMemberRepositoryPort memberRepository,
                                    ProjectRepositoryPort projectRepository,
                                    NotificationService notificationService,
                                    DatabaseClient databaseClient,
                                    LegacyTenantService legacyTenantService,
                                    @Value("${app.base-url}") String baseUrl) {
        this.tenantContextHolder = tenantContextHolder;
        this.subscriptionPort = subscriptionPort;
        this.userValidationPort = userValidationPort;
        this.memberRepository = memberRepository;
        this.projectRepository = projectRepository;
        this.notificationService = notificationService;
        this.databaseClient = databaseClient;
        this.legacyTenantService = legacyTenantService;
        this.baseUrl = baseUrl;
    }

    @Override
    @Transactional
    public Mono<ProjectMember> inviteMember(InviteMemberCommand command) {
        return tenantContextHolder.getTenantId()
            .flatMap(tenantId ->
                subscriptionPort.isProjectModuleEnabled(tenantId)
                    .flatMap(enabled -> {
                        if (!enabled) {
                            return Mono.error(new TenantModuleDisabledException(tenantId));
                        }
                        return tenantContextHolder.getCurrentUserId()
                            .flatMap(inviterId ->
                                userValidationPort.getGlobalRoleByUserId(inviterId, tenantId)
                                    .flatMap(globalRole ->
                                        memberRepository.findByProjectIdAndUserId(command.projectId(), inviterId)
                                            .map(Optional::of)
                                            .defaultIfEmpty(Optional.<ProjectMember>empty())
                                            .flatMap(opt -> {
                                                var projectRole = opt.map(ProjectMember::projectRole).orElse(null);
                                                if (!ProjectPermissionPolicy.canManageSprints(globalRole, projectRole)) {
                                                    return Mono.error(new InsufficientProjectPermissionException(inviterId, "invite member"));
                                                }
                                                return userValidationPort.userBelongsToTenant(command.userId(), tenantId)
                                                    .flatMap(belongs -> {
                                                        if (!belongs) {
                                                            return Mono.error(new IllegalStateException("Usuario no pertenece al tenant"));
                                                        }
                                                        return memberRepository.findByProjectIdAndUserId(command.projectId(), command.userId())
                                                            .flatMap(existing -> Mono.<ProjectMember>error(new IllegalStateException("Usuario ya es miembro")))
                                                            .switchIfEmpty(Mono.defer(() -> {
                                                                var member = new ProjectMember(
                                                                    command.projectId(),
                                                                    command.userId(),
                                                                    tenantId,
                                                                    command.role(),
                                                                    Instant.now()
                                                                );
                                                                return memberRepository.save(member);
                                                            }));
                                                    });
                                            })
                                    )
                                    .flatMap(member -> {
                                        sendInviteNotification(member, command, inviterId, tenantId)
                                            .subscribeOn(Schedulers.boundedElastic())
                                            .subscribe();
                                        return Mono.just(member);
                                    })
                            );
                    })
            )
            .switchIfEmpty(Mono.error(new TenantContextMissingException()));
    }

    private Mono<Void> sendInviteNotification(ProjectMember member, InviteMemberCommand command,
                                               String inviterId, String tenantId) {
        Mono<String> schema = legacyTenantService.findBySlug(tenantId)
            .map(TenantRecord::schema)
            .defaultIfEmpty("tenant_" + tenantId);

        Mono<String> projectName = projectRepository.findByIdAndTenantId(command.projectId(), tenantId)
            .map(p -> p.name())
            .defaultIfEmpty("Proyecto");

        Mono<String> logoUrl = legacyTenantService.findBySlug(tenantId)
            .map(TenantRecord::logoUrl)
            .defaultIfEmpty("https://logos-softlond.s3.us-east-1.amazonaws.com/tsx_logo_principal.webp");

        Mono<String> inviterName = schema.flatMap(s ->
            databaseClient.sql(
                    "SELECT username, email, roles FROM " + s + ".users WHERE username = :username")
                .bind("username", inviterId)
                .fetch()
                .one()
                .map(row -> {
                    String nombre = (String) row.get("nombre");
                    return nombre != null ? nombre : (String) row.get("username");
                })
                .defaultIfEmpty(inviterId)
                .onErrorResume(e -> Mono.just(inviterId))
        );

        Mono<String> userEmail = schema.flatMap(s ->
            databaseClient.sql(
                    "SELECT username, email, roles, COALESCE(nombre, username) AS nombre FROM " + s + ".users WHERE username = :username")
                .bind("username", command.userId())
                .fetch()
                .one()
                .map(row -> {
                    String email = (String) row.get("email");
                    return email != null ? email : (String) row.get("username");
                })
                .defaultIfEmpty(command.userId())
                .onErrorResume(e -> Mono.just(command.userId()))
        );

        Mono<String> userName = schema.flatMap(s ->
            databaseClient.sql(
                    "SELECT username, email, roles, COALESCE(nombre, username) AS nombre FROM " + s + ".users WHERE username = :username")
                .bind("username", command.userId())
                .fetch()
                .one()
                .map(row -> (String) row.get("nombre"))
                .defaultIfEmpty(command.userId())
                .onErrorResume(e -> Mono.just(command.userId()))
        );

        return Mono.zip(projectName, inviterName, userEmail, userName, logoUrl)
            .flatMap(tuple -> {
                String pName = tuple.getT1();
                String iName = tuple.getT2();
                String uEmail = tuple.getT3();
                String uName = tuple.getT4();
                String lUrl = tuple.getT5();
                String roleLabel = translateRole(member.projectRole().name());
                String acceptUrl = baseUrl + "/projects/" + member.projectId();
                return notificationService.sendProjectInviteEmail(
                    uEmail, uName, tenantId, pName, iName, roleLabel, acceptUrl, lUrl
                );
            });
    }

    private static String translateRole(String role) {
        if (role == null) return "Miembro";
        return switch (role) {
            case "PM" -> "Project Manager";
            case "PO" -> "Product Owner";
            case "DEVELOPER" -> "Desarrollador";
            case "VIEWER" -> "Espectador";
            default -> role;
        };
    }
}

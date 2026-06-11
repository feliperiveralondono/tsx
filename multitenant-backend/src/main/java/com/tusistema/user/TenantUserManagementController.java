package com.tusistema.user;

import com.tusistema.model.UserRecord;
import com.tusistema.service.LegacyTenantService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/v1/admin/users")
public class TenantUserManagementController {

    private final UserInviteService userInviteService;
    private final PasswordResetService passwordResetService;
    private final LegacyTenantService legacyTenantService;

    public TenantUserManagementController(UserInviteService userInviteService,
                                            PasswordResetService passwordResetService,
                                            LegacyTenantService legacyTenantService) {
        this.userInviteService = userInviteService;
        this.passwordResetService = passwordResetService;
        this.legacyTenantService = legacyTenantService;
    }

    private Mono<String> resolveSchema(String tenantId) {
        return legacyTenantService.findBySlug(tenantId)
                .map(record -> record.schema());
    }

    @GetMapping
    public Flux<UserRecord> listUsers(@RequestHeader("X-Tenant-ID") String tenantId) {
        return resolveSchema(tenantId)
                .flatMapMany(schema -> userInviteService.listUsers(schema));
    }

    @PostMapping("/invite")
    @ResponseStatus(HttpStatus.CREATED)
    public Mono<UserInviteService.InviteResult> inviteUser(
            @RequestBody InviteRequest request,
            @RequestHeader("X-Tenant-ID") String tenantId) {
        return resolveSchema(tenantId)
                .flatMap(schema -> userInviteService.inviteToTenant(request, schema, tenantId))
                .switchIfEmpty(Mono.error(new ResponseStatusException(
                        HttpStatus.INTERNAL_SERVER_ERROR,
                        "El usuario se creó pero no se pudo enviar el correo de activación")));
    }

    @PatchMapping("/{userId}")
    @ResponseStatus(HttpStatus.OK)
    public Mono<Void> updateUser(
            @PathVariable long userId,
            @RequestBody UpdateUserRequest request,
            @RequestHeader("X-Tenant-ID") String tenantId) {
        return resolveSchema(tenantId)
                .flatMap(schema -> userInviteService.updateUser(
                        schema, userId, request.username(), request.email(), request.roles()));
    }

    @DeleteMapping("/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public Mono<Void> deleteUser(
            @PathVariable long userId,
            @RequestHeader("X-Tenant-ID") String tenantId) {
        return resolveSchema(tenantId)
                .flatMap(schema -> userInviteService.deleteUser(schema, userId));
    }

    @PostMapping("/{userId}/reset-password")
    @ResponseStatus(HttpStatus.OK)
    public Mono<Void> adminResetPassword(
            @PathVariable long userId,
            @RequestHeader("X-Tenant-ID") String tenantId) {
        return resolveSchema(tenantId)
                .flatMap(schema -> passwordResetService.adminResetPassword(
                        schema, userId, tenantId));
    }

    @PostMapping("/{userId}/force-reset-password")
    @ResponseStatus(HttpStatus.OK)
    public Mono<Void> adminForceResetPassword(
            @PathVariable long userId,
            @RequestBody AdminResetPasswordRequest request,
            @RequestHeader("X-Tenant-ID") String tenantId) {
        return resolveSchema(tenantId)
                .flatMap(schema -> passwordResetService.adminForceResetPassword(
                        schema, userId, request.password()));
    }
}

record UpdateUserRequest(String username, String email, String roles) {}

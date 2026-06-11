import { Component, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserService } from '../../services/user.service';
import { TenantService } from '../../services/tenant.service';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { ToastComponent } from '../toast/toast.component';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog.component';
import { InviteUserRequest, UserRecord } from '../../models/tenant.model';

@Component({
  selector: 'app-user-management',
  standalone: true,
  imports: [CommonModule, FormsModule, ToastComponent, ConfirmDialogComponent],
  template: `
    <div class="min-h-screen">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">

        <!-- Header -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <h1 class="text-2xl sm:text-3xl font-bold" style="color: var(--neutral-700);">Usuarios</h1>
            <p class="mt-1 text-sm" style="color: var(--neutral-500);">Gestiona los usuarios de cada empresa</p>
          </div>
        </div>

        <!-- Tenant Selector (solo para Super Admin) -->
        @if (isSuperAdmin()) {
        <div class="rounded-xl p-4 sm:p-5 mb-6 sm:mb-8 border" style="background: var(--surface-card); border-color: var(--surface-card-border);">
          <label class="block text-sm font-medium mb-2" style="color: var(--neutral-500);">Empresa</label>
          <select (change)="onTenantChange($event)" [value]="selectedTenantId()"
                  class="w-full max-w-md px-3 py-2.5 rounded-lg border text-sm transition-all focus:outline-none"
                  style="background: var(--surface-card); border-color: var(--surface-card-border); color: var(--neutral-700);">
            <option value="" disabled style="background:var(--surface-card);color:var(--neutral-500);">Seleccionar empresa</option>
            @for (t of tenants(); track t.id) {
            <option [value]="t.slug || t.tenantId" style="background:var(--surface-card);color:var(--neutral-700);">
              {{ t.nombre || t.tenantId }}
            </option>
            }
          </select>
        </div>
        }

        @if (selectedTenantId()) {
        <!-- Actions -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <p class="text-sm" style="color: var(--neutral-500);">
            {{ users().length }} usuario{{ users().length !== 1 ? 's' : '' }}
          </p>
          <button (click)="showInviteForm.set(true)"
                  class="inline-flex items-center justify-center px-4 py-2 text-white text-sm font-semibold rounded-lg transition-all hover:opacity-90 w-full sm:w-auto"
                  style="background: var(--brand-primary);">
            <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
            </svg>
            Invitar usuario
          </button>
        </div>

        <!-- Invite Form Modal -->
        @if (showInviteForm()) {
        <div class="fixed inset-0 flex items-center justify-center z-50 p-4" style="background: var(--surface-overlay);">
          <div class="rounded-xl p-6 sm:p-8 w-full max-w-lg mx-auto border" style="background: var(--surface-card); border-color: var(--surface-card-border); max-height:90vh; overflow-y:auto;">
            <h2 class="text-xl font-semibold mb-6" style="color: var(--neutral-700);">Invitar usuario</h2>
            <div class="space-y-4">
              <div>
                <label class="block text-sm font-medium mb-1" style="color: var(--neutral-500);">Email</label>
                <input [(ngModel)]="inviteForm.email"
                       class="w-full px-3 py-2.5 rounded-lg border text-sm transition-all focus:outline-none"
                       style="background: var(--surface-card); border-color: var(--surface-card-border); color: var(--neutral-700);"
                       placeholder="usuario@ejemplo.com">
              </div>
              <div>
                <label class="block text-sm font-medium mb-1" style="color: var(--neutral-500);">Nombre</label>
                <input [(ngModel)]="inviteForm.nombre"
                       class="w-full px-3 py-2.5 rounded-lg border text-sm transition-all focus:outline-none"
                       style="background: var(--surface-card); border-color: var(--surface-card-border); color: var(--neutral-700);"
                       placeholder="Nombre del usuario">
              </div>
              <div>
                <label class="block text-sm font-medium mb-1" style="color: var(--neutral-500);">Rol</label>
                <select [(ngModel)]="inviteForm.rol"
                        class="w-full px-3 py-2.5 rounded-lg border text-sm transition-all focus:outline-none"
                        style="background: var(--surface-card); border-color: var(--surface-card-border); color: var(--neutral-700);">
                  <option value="USER" style="background:var(--surface-card);color:var(--neutral-700);">Usuario final</option>
                  <option value="AGENTE" style="background:var(--surface-card);color:var(--neutral-700);">Agente de soporte</option>
                  @if (!isSuperAdmin()) {
                  <option value="PM" style="background:var(--surface-card);color:var(--neutral-700);">Project Manager</option>
                  <option value="PO" style="background:var(--surface-card);color:var(--neutral-700);">Product Owner</option>
                  <option value="DEVELOPER" style="background:var(--surface-card);color:var(--neutral-700);">Desarrollador</option>
                  <option value="VIEWER" style="background:var(--surface-card);color:var(--neutral-700);">Espectador</option>
                  }
                  @if (isSuperAdmin()) {
                  <option value="ADMIN" style="background:var(--surface-card);color:var(--neutral-700);">Administrador</option>
                  <option value="SUPER_ADMIN" style="background:var(--surface-card);color:var(--neutral-700);">Super Admin</option>
                  }
                </select>
              </div>

              @if (inviteResult()) {
              <div class="rounded-lg p-4 border" style="background: var(--brand-success-light); border-color: var(--brand-success);">
                <p class="text-sm font-medium mb-2" style="color: var(--brand-success);">Usuario creado exitosamente</p>
                <p class="text-xs mb-1" style="color: var(--neutral-500);">Link de activaci&oacute;n (solo desarrollo):</p>
                <code class="text-xs break-all" style="color: var(--brand-primary);">{{ inviteResult() }}</code>
              </div>
              }

              @if (inviteError()) {
              <div class="p-3 rounded-lg text-sm" style="background: rgba(255, 77, 109, 0.1); color: var(--brand-error); border: 1px solid rgba(255, 77, 109, 0.3);">
                {{ inviteError() }}
              </div>
              }

              <div class="flex flex-col-reverse sm:flex-row justify-end gap-3 mt-6 pt-4" style="border-top: 1px solid var(--surface-card-border);">
                <button (click)="closeInviteForm()"
                        class="px-4 py-2 text-sm font-medium rounded-lg transition-all w-full sm:w-auto"
                        style="background: var(--surface-card-border); color: var(--neutral-500);">
                  Cerrar
                </button>
                <button (click)="submitInvite()" [disabled]="!inviteForm.email || !inviteForm.nombre || submitting()"
                        class="px-5 py-2 text-sm font-semibold rounded-lg text-white transition-all disabled:opacity-40 hover:opacity-90 w-full sm:w-auto"
                        style="background: var(--brand-primary);">
                  {{ submitting() ? 'Enviando...' : 'Invitar' }}
                </button>
              </div>
            </div>
          </div>
        </div>
        }

        <!-- Edit User Modal -->
        @if (showEditModal()) {
        <div class="fixed inset-0 flex items-center justify-center z-50 p-4" style="background: var(--surface-overlay);">
          <div class="rounded-xl p-6 sm:p-8 w-full max-w-lg mx-auto border" style="background: var(--surface-card); border-color: var(--surface-card-border); max-height:90vh; overflow-y:auto;">
            <h2 class="text-xl font-semibold mb-6" style="color: var(--neutral-700);">Editar usuario</h2>
            <div class="space-y-4">
              <div>
                <label class="block text-sm font-medium mb-1" style="color: var(--neutral-500);">Nombre</label>
                <input [(ngModel)]="editForm.username"
                       class="w-full px-3 py-2.5 rounded-lg border text-sm transition-all focus:outline-none"
                       style="background: var(--surface-card); border-color: var(--surface-card-border); color: var(--neutral-700);"
                       placeholder="Nombre del usuario">
              </div>
              <div>
                <label class="block text-sm font-medium mb-1" style="color: var(--neutral-500);">Email</label>
                <input [(ngModel)]="editForm.email"
                       class="w-full px-3 py-2.5 rounded-lg border text-sm transition-all focus:outline-none"
                       style="background: var(--surface-card); border-color: var(--surface-card-border); color: var(--neutral-700);"
                       placeholder="Email del usuario">
              </div>
              <div>
                <label class="block text-sm font-medium mb-1" style="color: var(--neutral-500);">Rol</label>
                <select [(ngModel)]="editForm.roles"
                        class="w-full px-3 py-2.5 rounded-lg border text-sm transition-all focus:outline-none"
                        style="background: var(--surface-card); border-color: var(--surface-card-border); color: var(--neutral-700);">
                  <option value="USER" style="background:var(--surface-card);color:var(--neutral-700);">Usuario final</option>
                  <option value="AGENTE" style="background:var(--surface-card);color:var(--neutral-700);">Agente de soporte</option>
                  @if (!isSuperAdmin()) {
                  <option value="PM" style="background:var(--surface-card);color:var(--neutral-700);">Project Manager</option>
                  <option value="PO" style="background:var(--surface-card);color:var(--neutral-700);">Product Owner</option>
                  <option value="DEVELOPER" style="background:var(--surface-card);color:var(--neutral-700);">Desarrollador</option>
                  <option value="VIEWER" style="background:var(--surface-card);color:var(--neutral-700);">Espectador</option>
                  }
                  @if (isSuperAdmin()) {
                  <option value="ADMIN" style="background:var(--surface-card);color:var(--neutral-700);">Administrador</option>
                  <option value="SUPER_ADMIN" style="background:var(--surface-card);color:var(--neutral-700);">Super Admin</option>
                  }
                </select>
              </div>

              @if (editError()) {
              <div class="p-3 rounded-lg text-sm" style="background: rgba(255, 77, 109, 0.1); color: var(--brand-error); border: 1px solid rgba(255, 77, 109, 0.3);">
                {{ editError() }}
              </div>
              }

              @if (editSuccess()) {
              <div class="p-3 rounded-lg text-sm" style="background: var(--brand-success-light); color: var(--brand-success); border: 1px solid var(--brand-success);">
                {{ editSuccess() }}
              </div>
              }

              <div class="flex flex-col-reverse sm:flex-row justify-end gap-3 mt-6 pt-4" style="border-top: 1px solid var(--surface-card-border);">
                <button (click)="closeEditModal()"
                        class="px-4 py-2 text-sm font-medium rounded-lg transition-all w-full sm:w-auto"
                        style="background: var(--surface-card-border); color: var(--neutral-500);">
                  Cancelar
                </button>
                <button (click)="submitEdit()" [disabled]="!editForm.username || !editForm.email || editSubmitting()"
                        class="px-5 py-2 text-sm font-semibold rounded-lg text-white transition-all disabled:opacity-40 hover:opacity-90 w-full sm:w-auto"
                        style="background: var(--brand-primary);">
                  {{ editSubmitting() ? 'Guardando...' : 'Guardar' }}
                </button>
              </div>
            </div>
          </div>
        </div>
        }

        <!-- Force Reset Password Modal -->
        @if (showResetModal()) {
        <div class="fixed inset-0 flex items-center justify-center z-50 p-4" style="background: var(--surface-overlay);">
          <div class="rounded-xl p-6 sm:p-8 w-full max-w-lg mx-auto border" style="background: var(--surface-card); border-color: var(--surface-card-border); max-height:90vh; overflow-y:auto;">
            <h2 class="text-xl font-semibold mb-6" style="color: var(--neutral-700);">Restablecer contrase&ntilde;a</h2>
            <p class="text-sm mb-4" style="color: var(--neutral-500);">Ingresa la nueva contrase&ntilde;a para el usuario</p>

            <div class="space-y-4">
              <div>
                <input [(ngModel)]="resetPasswordValue" (input)="validateResetPassword()" type="password"
                       class="w-full px-3 py-2.5 rounded-lg border text-sm transition-all focus:outline-none"
                       style="background: var(--surface-card); border-color: var(--surface-card-border); color: var(--neutral-700);"
                       placeholder="Nueva contrase&ntilde;a">
              </div>

              <div class="space-y-2">
                @for (r of resetRules; track r.label) {
                <div class="flex items-center gap-2 text-sm transition-all duration-200"
                     [style.color]="r.checked() ? 'var(--brand-success)' : 'var(--neutral-500)'">
                  <span class="inline-flex items-center justify-center w-4 h-4 flex-shrink-0">
                    @if (r.checked()) {
                    <svg class="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"/>
                    </svg>
                    } @else {
                    <svg class="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <circle cx="12" cy="12" r="10" stroke-width="2"/>
                    </svg>
                    }
                  </span>
                  <span>{{ r.label }}</span>
                </div>
                }
              </div>

              @if (resetError()) {
              <div class="p-3 rounded-lg text-sm" style="background: rgba(255, 77, 109, 0.1); color: var(--brand-error); border: 1px solid rgba(255, 77, 109, 0.3);">
                {{ resetError() }}
              </div>
              }

              @if (resetSuccess()) {
              <div class="p-3 rounded-lg text-sm" style="background: var(--brand-success-light); color: var(--brand-success); border: 1px solid var(--brand-success);">
                {{ resetSuccess() }}
              </div>
              }

              <div class="flex flex-col-reverse sm:flex-row justify-end gap-3 mt-6 pt-4" style="border-top: 1px solid var(--surface-card-border);">
                <button (click)="closeResetModal()"
                        class="px-4 py-2 text-sm font-medium rounded-lg transition-all w-full sm:w-auto"
                        style="background: var(--surface-card-border); color: var(--neutral-500);">
                  Cancelar
                </button>
                <button (click)="submitForceReset()" [disabled]="!allResetValid() || resetSubmitting()"
                        class="px-5 py-2 text-sm font-semibold rounded-lg text-white transition-all disabled:opacity-40 hover:opacity-90 w-full sm:w-auto"
                        style="background: var(--brand-primary);">
                  {{ resetSubmitting() ? 'Guardando...' : 'Asignar contrase&ntilde;a' }}
                </button>
              </div>
            </div>
          </div>
        </div>
        }

        <!-- Users Table / Cards -->
        @if (userService.loading()) {
        <div class="text-center py-16">
          <div class="animate-spin rounded-full h-8 w-8 mx-auto" style="border: 2px solid var(--surface-card-border); border-top-color: var(--brand-primary);"></div>
          <p class="mt-3 text-sm" style="color: var(--neutral-500);">Cargando...</p>
        </div>
        } @else {
        <!-- Desktop table -->
        <div class="hidden lg:block rounded-xl border overflow-x-auto" style="background: var(--surface-card); border-color: var(--surface-card-border);">
          <table class="w-full min-w-[640px]">
            <thead>
              <tr>
                <th class="text-left px-5 py-3.5 text-xs font-semibold uppercase tracking-wider" style="color: var(--neutral-500);">Usuario</th>
                <th class="text-left px-5 py-3.5 text-xs font-semibold uppercase tracking-wider" style="color: var(--neutral-500);">Email</th>
                <th class="text-left px-5 py-3.5 text-xs font-semibold uppercase tracking-wider" style="color: var(--neutral-500);">Rol</th>
                <th class="text-left px-5 py-3.5 text-xs font-semibold uppercase tracking-wider" style="color: var(--neutral-500);">Estado</th>
                <th class="text-left px-5 py-3.5 text-xs font-semibold uppercase tracking-wider" style="color: var(--neutral-500);">Creado</th>
                <th class="text-right px-5 py-3.5 text-xs font-semibold uppercase tracking-wider" style="color: var(--neutral-500);">Acci&oacute;n</th>
              </tr>
            </thead>
            <tbody class="divide-y" style="border-color: var(--surface-card-border);">
              @for (u of users(); track u.id) {
              <tr class="transition-colors hover:opacity-90">
                <td class="px-5 py-4">
                  <p class="text-sm font-medium" style="color: var(--neutral-700);">{{ u.username }}</p>
                </td>
                <td class="px-5 py-4">
                  <p class="text-sm" style="color: var(--neutral-500);">{{ u.email }}</p>
                </td>
                <td class="px-5 py-4">
                  <span class="inline-flex px-2.5 py-1 rounded-full text-xs font-medium"
                        style="background: rgba(132, 84, 209, 0.1); color: var(--brand-primary); border: 1px solid rgba(132, 84, 209, 0.3);">
                    {{ u.roles }}
                  </span>
                </td>
                <td class="px-5 py-4">
                  @if (u.enabled) {
                  <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium"
                        style="background: var(--brand-success); color: white; border: 1px solid var(--brand-success);">
                    <span class="w-1.5 h-1.5 rounded-full" style="background: white;"></span>
                    Activo
                  </span>
                  } @else {
                  <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium"
                        style="background: rgba(255, 204, 0, 0.1); color: var(--brand-warning); border: 1px solid rgba(255, 204, 0, 0.3);">
                    <span class="w-1.5 h-1.5 rounded-full" style="background: var(--brand-warning);"></span>
                    Pendiente
                  </span>
                  }
                </td>
                <td class="px-5 py-4">
                  <p class="text-sm" style="color: var(--neutral-500);">{{ u.createdAt }}</p>
                </td>
                <td class="px-5 py-4 text-right whitespace-nowrap">
                  <button (click)="openEditModal(u)"
                          class="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-lg transition-all hover:opacity-90 mr-2"
                          style="background: rgba(59, 130, 246, 0.15); color: #3B82F6; border: 1px solid rgba(59, 130, 246, 0.3);">
                    <svg class="w-3.5 h-3.5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                    </svg>
                    Editar
                  </button>
                  <button (click)="openResetModal(u)"
                          class="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-lg transition-all hover:opacity-90 mr-2"
                          style="background: rgba(132, 84, 209, 0.15); color: var(--brand-primary); border: 1px solid rgba(132, 84, 209, 0.3);">
                    <svg class="w-3.5 h-3.5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
                    </svg>
                    Reset password
                  </button>
                  <button (click)="deleteUser(u)" [disabled]="deletingId() === u.id"
                          class="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-lg transition-all disabled:opacity-40 hover:opacity-90"
                          style="background: rgba(255, 77, 109, 0.15); color: var(--brand-error); border: 1px solid rgba(255, 77, 109, 0.3);">
                    @if (deletingId() === u.id) {
                    <span class="inline-block w-3 h-3 border-2 rounded-full animate-spin mr-1.5" style="border-color: var(--brand-error) transparent var(--brand-error) transparent;"></span>
                    Eliminando...
                    } @else {
                    <svg class="w-3.5 h-3.5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                    </svg>
                    Eliminar
                    }
                  </button>
                </td>
              </tr>
              } @empty {
              <tr>
                <td colspan="6" class="px-5 py-16 text-center text-sm" style="color: var(--neutral-500);">
                  No hay usuarios en esta empresa
                </td>
              </tr>
              }
            </tbody>
          </table>
        </div>

        <!-- Mobile/tablet cards -->
        <div class="lg:hidden flex flex-col gap-3">
          @for (u of users(); track u.id) {
          <div class="rounded-xl border p-4" style="background: var(--surface-card); border-color: var(--surface-card-border);">
            <div class="flex items-start justify-between gap-3 mb-3">
              <div class="min-w-0 flex-1">
                <p class="text-sm font-semibold truncate" style="color: var(--neutral-700);">{{ u.username }}</p>
                <p class="text-xs truncate mt-0.5" style="color: var(--neutral-500);">{{ u.email }}</p>
              </div>
              @if (u.enabled) {
              <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium flex-shrink-0"
                    style="background: var(--brand-success); color: white;">
                <span class="w-1.5 h-1.5 rounded-full" style="background: white;"></span>
                Activo
              </span>
              } @else {
              <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium flex-shrink-0"
                    style="background: rgba(255, 204, 0, 0.1); color: var(--brand-warning); border: 1px solid rgba(255, 204, 0, 0.3);">
                <span class="w-1.5 h-1.5 rounded-full" style="background: var(--brand-warning);"></span>
                Pendiente
              </span>
              }
            </div>

            <div class="grid grid-cols-2 gap-2 mb-3 text-xs">
              <div>
                <span class="font-medium" style="color: var(--neutral-500);">Rol</span>
                <p class="mt-0.5">
                  <span class="inline-flex px-2 py-0.5 rounded-full text-xs font-medium"
                        style="background: rgba(132, 84, 209, 0.1); color: var(--brand-primary); border: 1px solid rgba(132, 84, 209, 0.3);">
                    {{ u.roles }}
                  </span>
                </p>
              </div>
              <div>
                <span class="font-medium" style="color: var(--neutral-500);">Creado</span>
                <p class="mt-0.5" style="color: var(--neutral-700);">{{ u.createdAt }}</p>
              </div>
            </div>

            <div class="flex flex-wrap gap-2 pt-3" style="border-top: 1px solid var(--surface-card-border);">
              <button (click)="openEditModal(u)"
                      class="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-lg transition-all hover:opacity-90"
                      style="background: rgba(59, 130, 246, 0.15); color: #3B82F6; border: 1px solid rgba(59, 130, 246, 0.3);">
                <svg class="w-3.5 h-3.5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                </svg>
                Editar
              </button>
              <button (click)="openResetModal(u)"
                      class="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-lg transition-all hover:opacity-90"
                      style="background: rgba(132, 84, 209, 0.15); color: var(--brand-primary); border: 1px solid rgba(132, 84, 209, 0.3);">
                <svg class="w-3.5 h-3.5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
                </svg>
                Reset password
              </button>
              <button (click)="deleteUser(u)" [disabled]="deletingId() === u.id"
                      class="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-lg transition-all disabled:opacity-40 hover:opacity-90"
                      style="background: rgba(255, 77, 109, 0.15); color: var(--brand-error); border: 1px solid rgba(255, 77, 109, 0.3);">
                <svg class="w-3.5 h-3.5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                </svg>
                Eliminar
              </button>
            </div>
          </div>
          } @empty {
          <div class="text-center py-16 text-sm" style="color: var(--neutral-500);">
            No hay usuarios en esta empresa
          </div>
          }
        </div>
        }
        }
      </div>
    </div>

    <app-toast/>
    <app-confirm-dialog/>
  `
})
export class UserManagementComponent implements OnInit {
  private tenantService = inject(TenantService);
  private auth = inject(AuthService);
  userService = inject(UserService);
  private toastSvc = inject(ToastService);
  private confirmDialog = viewChild(ConfirmDialogComponent);

  isSuperAdmin = computed(() => this.auth.isSuperAdmin());
  userTenant = computed(() => this.auth.userTenant());

  tenants = this.tenantService.tenants;
  users = this.userService.users;

  selectedTenantId = signal('');
  showInviteForm = signal(false);
  submitting = signal(false);
  deletingId = signal<number | null>(null);
  inviteResult = signal('');
  inviteError = signal('');

  showEditModal = signal(false);
  editUserId = signal<number | null>(null);
  editSubmitting = signal(false);
  editError = signal('');
  editSuccess = signal('');
  editForm = { username: '', email: '', roles: 'USER' };

  showResetModal = signal(false);
  resetUserId = signal<number | null>(null);
  resetPasswordValue = '';
  resetSubmitting = signal(false);
  resetError = signal('');
  resetSuccess = signal('');
  resetRules = [
    { label: 'Mínimo 8 caracteres', checked: signal(false) },
    { label: 'Una mayúscula', checked: signal(false) },
    { label: 'Un número', checked: signal(false) }
  ];

  inviteForm: InviteUserRequest = { email: '', nombre: '', rol: 'USER' };

  ngOnInit(): void {
    if (this.isSuperAdmin()) {
      this.tenantService.fetchTenants().subscribe();
    } else {
      const tenant = this.userTenant();
      if (tenant) {
        this.selectedTenantId.set(tenant);
        this.userService.fetchCurrentTenantUsers().subscribe();
      }
    }
  }

  onTenantChange(event: Event): void {
    const tenantId = (event.target as HTMLSelectElement).value;
    this.selectedTenantId.set(tenantId);
    if (tenantId) {
      this.userService.fetchUsers(tenantId).subscribe();
    }
  }

  closeInviteForm(): void {
    this.showInviteForm.set(false);
    this.inviteResult.set('');
    this.inviteError.set('');
    this.inviteForm = { email: '', nombre: '', rol: 'USER' };
  }

  submitInvite(): void {
    if (!this.inviteForm.email || !this.inviteForm.nombre) return;
    this.submitting.set(true);
    this.inviteResult.set('');
    this.inviteError.set('');

    const invite$ = this.isSuperAdmin()
      ? this.userService.inviteUser(this.selectedTenantId(), this.inviteForm)
      : this.userService.inviteCurrentTenantUser(this.inviteForm);

    invite$.subscribe({
      next: result => {
        this.submitting.set(false);
        this.inviteResult.set(result.activationLink);
        setTimeout(() => this.closeInviteForm(), 2000);
      },
      error: err => {
        this.submitting.set(false);
        this.inviteError.set(err.error?.message || 'Error al invitar usuario');
      }
    });
  }

  async deleteUser(user: UserRecord): Promise<void> {
    const label = user.enabled ? 'usuario activo' : 'invitaci&oacute;n pendiente';
    const confirmed = await this.confirmDialog()!.show({
      title: 'Eliminar ' + label,
      message: '&iquest;Eliminar este ' + label + '? Esta acci&oacute;n no se puede deshacer.',
      confirmText: 'Eliminar',
      cancelText: 'Cancelar',
      confirmClass: 'bg-red-600 hover:bg-red-700'
    });
    if (!confirmed) return;

    this.deletingId.set(user.id);
    const delete$ = this.isSuperAdmin()
      ? this.userService.deleteInvite(this.selectedTenantId(), user.id)
      : this.userService.deleteCurrentTenantUser(user.id);

    delete$.subscribe({
      next: () => {
        this.deletingId.set(null);
        this.toastSvc.show('Usuario eliminado exitosamente', 'success');
      },
      error: err => {
        this.deletingId.set(null);
        this.toastSvc.show(err.error?.message || 'Error al eliminar el usuario', 'error');
      }
    });
  }

  openEditModal(user: UserRecord): void {
    this.editUserId.set(user.id);
    this.editForm = { username: user.username, email: user.email, roles: user.roles };
    this.editError.set('');
    this.editSuccess.set('');
    this.editSubmitting.set(false);
    this.showEditModal.set(true);
  }

  closeEditModal(): void {
    this.showEditModal.set(false);
    this.editUserId.set(null);
    this.editError.set('');
    this.editSuccess.set('');
  }

  submitEdit(): void {
    const userId = this.editUserId();
    if (!userId || !this.editForm.username || !this.editForm.email) return;
    this.editSubmitting.set(true);
    this.editError.set('');
    this.editSuccess.set('');

    const edit$ = this.isSuperAdmin()
      ? this.userService.updateUser(this.selectedTenantId(), userId, this.editForm)
      : this.userService.updateCurrentTenantUser(userId, this.editForm);

    edit$.subscribe({
      next: () => {
        this.editSubmitting.set(false);
        this.editSuccess.set('Usuario actualizado exitosamente');
        this.toastSvc.show('Usuario actualizado exitosamente', 'success');
        setTimeout(() => this.closeEditModal(), 1000);
      },
      error: err => {
        this.editSubmitting.set(false);
        this.editError.set(err.error?.message || 'Error al actualizar el usuario');
      }
    });
  }

  openResetModal(user: { id: number }): void {
    this.resetUserId.set(user.id);
    this.resetPasswordValue = '';
    this.resetError.set('');
    this.resetSuccess.set('');
    this.resetRules.forEach(r => r.checked.set(false));
    this.showResetModal.set(true);
  }

  closeResetModal(): void {
    this.showResetModal.set(false);
    this.resetUserId.set(null);
    this.resetPasswordValue = '';
    this.resetError.set('');
    this.resetSuccess.set('');
    this.resetSubmitting.set(false);
    this.resetRules.forEach(r => r.checked.set(false));
  }

  validateResetPassword(): void {
    this.resetRules[0].checked.set(this.resetPasswordValue.length >= 8);
    this.resetRules[1].checked.set(/[A-Z]/.test(this.resetPasswordValue));
    this.resetRules[2].checked.set(/\d/.test(this.resetPasswordValue));
  }

  allResetValid(): boolean {
    return this.resetRules.every(r => r.checked());
  }

  submitForceReset(): void {
    const userId = this.resetUserId();
    if (!userId || !this.allResetValid()) return;
    this.resetSubmitting.set(true);
    this.resetError.set('');
    this.resetSuccess.set('');

    const reset$ = this.isSuperAdmin()
      ? this.userService.forceResetPassword(this.selectedTenantId(), userId, this.resetPasswordValue)
      : this.userService.forceResetCurrentTenantPassword(userId, this.resetPasswordValue);

    reset$.subscribe({
      next: () => {
        this.resetSubmitting.set(false);
        this.resetSuccess.set('Contraseña asignada exitosamente');
      },
      error: err => {
        this.resetSubmitting.set(false);
        this.resetError.set(err.error?.message || 'Error al asignar la contraseña');
      }
    });
  }
}

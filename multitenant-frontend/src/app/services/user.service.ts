import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { UserRecord, InviteUserRequest, InviteResult, UpdateUserRequest } from '../models/tenant.model';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly baseUrl = '/admin/tenants';
  private readonly usersSignal = signal<UserRecord[]>([]);
  private readonly loadingSignal = signal(false);

  readonly users = this.usersSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();

  constructor(private http: HttpClient) {}

  fetchCurrentTenantUsers(): Observable<UserRecord[]> {
    this.loadingSignal.set(true);
    return this.http.get<UserRecord[]>('/api/v1/admin/users').pipe(
      tap(users => {
        this.usersSignal.set(users);
        this.loadingSignal.set(false);
      })
    );
  }

  fetchUsers(tenantId: string): Observable<UserRecord[]> {
    this.loadingSignal.set(true);
    return this.http.get<UserRecord[]>(`${this.baseUrl}/${tenantId}/users`).pipe(
      tap(users => {
        this.usersSignal.set(users);
        this.loadingSignal.set(false);
      })
    );
  }

  inviteCurrentTenantUser(request: InviteUserRequest): Observable<InviteResult> {
    return this.http.post<InviteResult>('/api/v1/admin/users/invite', request).pipe(
      tap(result => {
        this.usersSignal.update(list => [...list, {
          id: result.userId,
          username: request.email,
          email: request.email,
          roles: request.rol,
          enabled: false,
          createdAt: new Date().toISOString()
        }]);
      })
    );
  }

  deleteCurrentTenantInvite(userId: number): Observable<void> {
    return this.http.delete<void>(`/api/v1/admin/users/${userId}`).pipe(
      tap(() => {
        this.usersSignal.update(list => list.filter(u => u.id !== userId));
      })
    );
  }

  forceResetCurrentTenantPassword(userId: number, password: string): Observable<void> {
    return this.http.post<void>(`/api/v1/admin/users/${userId}/force-reset-password`, { password });
  }

  inviteUser(tenantId: string, request: InviteUserRequest): Observable<InviteResult> {
    return this.http.post<InviteResult>(`${this.baseUrl}/${tenantId}/users/invite`, request).pipe(
      tap(result => {
        this.usersSignal.update(list => [...list, {
          id: result.userId,
          username: request.email,
          email: request.email,
          roles: request.rol,
          enabled: false,
          createdAt: new Date().toISOString()
        }]);
      })
    );
  }

  deleteInvite(tenantId: string, userId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${tenantId}/users/${userId}`).pipe(
      tap(() => {
        this.usersSignal.update(list => list.filter(u => u.id !== userId));
      })
    );
  }

  updateCurrentTenantUser(userId: number, request: UpdateUserRequest): Observable<void> {
    return this.http.patch<void>(`/api/v1/admin/users/${userId}`, request).pipe(
      tap(() => {
        this.usersSignal.update(list => list.map(u =>
          u.id === userId ? { ...u, username: request.username, email: request.email, roles: request.roles } : u
        ));
      })
    );
  }

  updateUser(tenantId: string, userId: number, request: UpdateUserRequest): Observable<void> {
    return this.http.patch<void>(`${this.baseUrl}/${tenantId}/users/${userId}`, request).pipe(
      tap(() => {
        this.usersSignal.update(list => list.map(u =>
          u.id === userId ? { ...u, username: request.username, email: request.email, roles: request.roles } : u
        ));
      })
    );
  }

  deleteCurrentTenantUser(userId: number): Observable<void> {
    return this.http.delete<void>(`/api/v1/admin/users/${userId}`).pipe(
      tap(() => {
        this.usersSignal.update(list => list.filter(u => u.id !== userId));
      })
    );
  }

  resetPassword(tenantId: string, userId: number): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/${tenantId}/users/${userId}/reset-password`, {});
  }

  forceResetPassword(tenantId: string, userId: number, password: string): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/${tenantId}/users/${userId}/force-reset-password`, { password });
  }
}

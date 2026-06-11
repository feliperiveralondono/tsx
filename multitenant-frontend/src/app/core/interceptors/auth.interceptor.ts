import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService as OldAuthService } from '../../services/auth.service';
import { environment } from '../../../environments/environment';
import { of } from 'rxjs';

const MOCK_LOGIN_DB: Record<string, { tenantId: string; roles: string[] }> = {
  'felipe.rivera@softlond.co': { tenantId: 'tenant-softlond', roles: ['ADMIN'] },
  'carlos@softlond.co': { tenantId: 'tenant-softlond', roles: ['AGENTE'] },
  'maria@softlond.co': { tenantId: 'tenant-softlond', roles: ['AGENTE'] },
  'juan@softlond.co': { tenantId: 'tenant-softlond', roles: ['USER'] },
  'sara@tsxtechnologies.com': { tenantId: 'tenant-tsx', roles: ['SUPER_ADMIN'] },
  'marcos@miempresa.com': { tenantId: 'tenant-tsx', roles: ['ADMIN'] },
  'pedro@miempresa.com': { tenantId: 'tenant-tsx', roles: ['AGENTE'] },
  'sofia@miempresa.com': { tenantId: 'tenant-tsx', roles: ['AGENTE'] },
  'diego@miempresa.com': { tenantId: 'tenant-tsx', roles: ['AGENTE'] },
  'luis@miempresa.com': { tenantId: 'tenant-tsx', roles: ['AGENTE'] },
  'ana@cliente.com': { tenantId: 'tenant-tsx', roles: ['USER'] },
  'admin@thurni.co': { tenantId: 'tenant-thurni', roles: ['ADMIN'] },
  'agente@thurni.co': { tenantId: 'tenant-thurni', roles: ['AGENTE'] },
  'usuario@thurni.co': { tenantId: 'tenant-thurni', roles: ['USER'] },
  'admin': { tenantId: 'default', roles: ['SUPER_ADMIN'] },
};

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (environment.useMock && req.url === '/auth/login' && req.method === 'POST') {
    const body = typeof req.body === 'object' && req.body !== null
      ? req.body as Record<string, unknown>
      : {};
    const username = String(body['username'] ?? 'felipe.rivera@softlond.co');
    const entry = MOCK_LOGIN_DB[username] ?? { tenantId: 'tenant-softlond', roles: ['ADMIN'] };
    const mockUser = {
      token: 'mock-token-abc123',
      username,
      tenantId: entry.tenantId,
      roles: entry.roles,
    };
    return of(new HttpResponse({ status: 200, body: mockUser }));
  }

  if (environment.useMock) {
    const mockPaths = [
      '/api/v1/agent/tickets',
      '/api/v1/tickets',
      '/api/v1/user/tickets',
      '/api/v1/admin/users',
      '/api/v1/admin/tenants',
      '/api/v1/analytics',
      '/api/v1/agent/reports',
      '/api/v1/email-settings',
      '/api/v1/sla',
      '/api/v1/escalations',
      '/api/v1/whatsapp',
      '/api/v1/trends',
      '/api/v1/ai',
      '/api/v1/admin/sla-defaults',
      '/api/v1/admin/escalation',
      '/api/v1/admin/email-settings',
      '/api/v1/admin/whatsapp-settings',
      '/api/v1/admin/tenants/modules',
      '/admin/tenants',
    ];
    const isMocked = mockPaths.some(p => req.url.startsWith(p));
    if (isMocked) {
      const body = req.method === 'GET' ? [] : { success: true, message: 'Mock success' };
      return of(new HttpResponse({ status: 200, body }));
    }
  }

  const oldAuth = inject(OldAuthService);
  const token = oldAuth.token();
  const user = oldAuth.user();
  const headers: Record<string, string> = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const tenantId = user?.tenantId
      || sessionStorage.getItem('currentTenantId')
      || localStorage.getItem('tenantId');
  if (tenantId) {
    headers['X-Tenant-ID'] = tenantId;
  }
  if (Object.keys(headers).length > 0) {
    return next(req.clone({ setHeaders: headers }));
  }
  return next(req);
};

import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';

export const tenantInterceptor: HttpInterceptorFn = (req, next) => {
  const tenantId = sessionStorage.getItem('currentTenantId')
      || localStorage.getItem('tenantId');

  if (tenantId) {
    const cloned = req.clone({
      setHeaders: { 'X-Tenant-ID': tenantId }
    });
    return next(cloned);
  }

  return next(req);
};

import { inject } from '@angular/core';
import { Router } from '@angular/router';
import type { CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';
import type { GlobalRole } from '../types/domain.types';

export const roleGuard: CanActivateFn = (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const requiredRoles = route.data['roles'] as GlobalRole[] | undefined;
  const currentRole = authService.globalRole();
  if (currentRole && requiredRoles?.includes(currentRole)) return true;
  return router.createUrlTree(['/forbidden']);
};

export const projectRoleGuard: CanActivateFn = (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const requiredProjectRoles = route.data['projectRoles'] as string[] | undefined;
  const projectId = route.params['projectId'] as string | undefined;
  if (!projectId) return router.createUrlTree(['/forbidden']);
  const projectRole = authService.getProjectRole(projectId);
  if (!projectRole) return router.createUrlTree(['/forbidden']);
  if (requiredProjectRoles?.includes(projectRole)) return true;
  return router.createUrlTree(['/forbidden']);
};

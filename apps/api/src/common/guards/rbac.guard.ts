import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator.js';
import { ROLES_KEY } from '../decorators/roles.decorator.js';
import type { OrgContext } from '../decorators/current-org.decorator.js';

@Injectable()
export class RbacGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Get required permissions from decorator
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // Get required roles from decorator
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // If no permissions or roles required, allow access
    if (!requiredPermissions?.length && !requiredRoles?.length) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const orgContext = request.orgContext as OrgContext;

    if (!orgContext) {
      throw new ForbiddenException('Organization context required for this action');
    }

    // Check roles if required
    if (requiredRoles?.length) {
      const hasRole = requiredRoles.includes(orgContext.role);
      if (!hasRole) {
        throw new ForbiddenException(
          `Required role: ${requiredRoles.join(' or ')}. Your role: ${orgContext.role}`
        );
      }
    }

    // Check permissions if required
    if (requiredPermissions?.length) {
      const hasAllPermissions = requiredPermissions.every((permission) =>
        orgContext.permissions.includes(permission)
      );

      if (!hasAllPermissions) {
        const missing = requiredPermissions.filter(
          (p) => !orgContext.permissions.includes(p)
        );
        throw new ForbiddenException(`Missing permissions: ${missing.join(', ')}`);
      }
    }

    return true;
  }
}

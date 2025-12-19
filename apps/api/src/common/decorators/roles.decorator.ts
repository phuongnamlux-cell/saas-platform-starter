import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';

/**
 * Decorator to require specific roles for a route
 * @param roles - Array of role strings (e.g., 'owner', 'admin', 'member')
 */
export const RequireRoles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { ROLE_PERMISSIONS } from '@saas/shared';
import type { OrgContext } from '../decorators/current-org.decorator.js';
import type { CurrentUserPayload } from '../decorators/current-user.decorator.js';

@Injectable()
export class OrgContextGuard implements CanActivate {
  constructor(private prisma: PrismaClient) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user as CurrentUserPayload;

    if (!user) {
      throw new ForbiddenException('Authentication required');
    }

    // Get org ID from route params or header
    const orgId = request.params.orgId || request.headers['x-org-id'];

    if (!orgId) {
      throw new ForbiddenException('Organization context required');
    }

    // Verify org exists
    const org = await this.prisma.org.findUnique({
      where: { id: orgId },
    });

    if (!org) {
      throw new NotFoundException('Organization not found');
    }

    // Get user's membership in this org
    const membership = await this.prisma.membership.findUnique({
      where: {
        orgId_userId: {
          orgId,
          userId: user.userId,
        },
      },
    });

    if (!membership) {
      throw new ForbiddenException('You are not a member of this organization');
    }

    if (membership.status !== 'active') {
      throw new ForbiddenException('Your membership is not active');
    }

    // Attach org context to request
    const orgContext: OrgContext = {
      orgId,
      role: membership.role,
      permissions: ROLE_PERMISSIONS[membership.role] || [],
    };

    request.orgContext = orgContext;

    return true;
  }
}

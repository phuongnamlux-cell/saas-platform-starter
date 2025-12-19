import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface OrgContext {
  orgId: string;
  role: string;
  permissions: string[];
}

/**
 * Decorator to get the current org context from request
 * Set by OrgContextGuard
 */
export const CurrentOrg = createParamDecorator(
  (data: keyof OrgContext | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const orgContext = request.orgContext as OrgContext;

    return data ? orgContext?.[data] : orgContext;
  }
);

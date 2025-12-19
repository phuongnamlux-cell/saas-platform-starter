import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable, tap } from 'rxjs';
import { AuditService } from './audit.service.js';

export const AUDIT_ACTION_KEY = 'auditAction';

export interface AuditMetadata {
  action: string;
  targetType?: string;
  getTargetId?: (request: unknown, response: unknown) => string | undefined;
  getMetadata?: (request: unknown, response: unknown) => Record<string, unknown> | undefined;
}

/**
 * Decorator to enable audit logging for a route
 */
export function AuditLog(metadata: AuditMetadata) {
  return function (target: object, propertyKey: string, descriptor: PropertyDescriptor) {
    Reflect.defineMetadata(AUDIT_ACTION_KEY, metadata, descriptor.value);
    return descriptor;
  };
}

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private reflector: Reflector,
    private auditService: AuditService
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const auditMetadata = this.reflector.get<AuditMetadata>(
      AUDIT_ACTION_KEY,
      context.getHandler()
    );

    // No audit metadata = skip logging
    if (!auditMetadata) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const orgContext = request.orgContext;

    // Must have authenticated user to audit
    if (!user?.userId) {
      return next.handle();
    }

    return next.handle().pipe(
      tap({
        next: (response) => {
          // Log successful action
          this.auditService.log({
            orgId: orgContext?.orgId || request.params?.orgId,
            actorUserId: user.userId,
            action: auditMetadata.action,
            targetType: auditMetadata.targetType,
            targetId: auditMetadata.getTargetId?.(request, response),
            metadata: auditMetadata.getMetadata?.(request, response),
            ip: request.ip,
            userAgent: request.headers['user-agent'],
          }).catch((err) => {
            // Log error but don't fail the request
            console.error('Failed to create audit log:', err);
          });
        },
        error: () => {
          // Optionally log failed attempts
          // We skip this by default to avoid noise
        },
      })
    );
  }
}

import { Injectable } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

export interface AuditLogEntry {
  orgId?: string;
  actorUserId: string;
  action: string;
  targetType?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
  ip?: string;
  userAgent?: string;
}

export interface AuditLogQuery {
  orgId?: string;
  actorUserId?: string;
  action?: string;
  from?: Date;
  to?: Date;
  limit?: number;
  offset?: number;
}

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaClient) {}

  /**
   * Create an audit log entry
   */
  async log(entry: AuditLogEntry): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        orgId: entry.orgId,
        actorUserId: entry.actorUserId,
        action: entry.action,
        targetType: entry.targetType,
        targetId: entry.targetId,
        metadata: entry.metadata,
        ip: entry.ip,
        userAgent: entry.userAgent,
      },
    });
  }

  /**
   * Query audit logs
   */
  async query(query: AuditLogQuery) {
    const where: Record<string, unknown> = {};

    if (query.orgId) {
      where.orgId = query.orgId;
    }

    if (query.actorUserId) {
      where.actorUserId = query.actorUserId;
    }

    if (query.action) {
      where.action = query.action;
    }

    if (query.from || query.to) {
      where.createdAt = {};
      if (query.from) {
        (where.createdAt as Record<string, unknown>).gte = query.from;
      }
      if (query.to) {
        (where.createdAt as Record<string, unknown>).lte = query.to;
      }
    }

    const [logs, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        include: {
          actor: {
            select: {
              id: true,
              email: true,
              name: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: query.limit || 50,
        skip: query.offset || 0,
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      logs,
      total,
      limit: query.limit || 50,
      offset: query.offset || 0,
    };
  }

  /**
   * Get audit log actions for documentation
   */
  static readonly ACTIONS = {
    // Auth
    AUTH_LOGIN: 'auth.login',
    AUTH_LOGOUT: 'auth.logout',
    AUTH_REGISTER: 'auth.register',
    AUTH_PASSWORD_RESET: 'auth.password_reset',

    // Org
    ORG_CREATE: 'org.create',
    ORG_UPDATE: 'org.update',
    ORG_DELETE: 'org.delete',

    // Members
    MEMBER_INVITE: 'member.invite',
    MEMBER_ACCEPT: 'member.accept',
    MEMBER_REMOVE: 'member.remove',
    MEMBER_ROLE_CHANGE: 'member.role_change',

    // Billing
    BILLING_SUBSCRIBE: 'billing.subscribe',
    BILLING_CANCEL: 'billing.cancel',
    BILLING_PLAN_CHANGE: 'billing.plan_change',
  } as const;
}

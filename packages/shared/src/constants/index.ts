// API versioning
export const API_VERSION = 'v1';
export const API_PREFIX = `/api/${API_VERSION}`;

// Auth constants
export const ACCESS_TOKEN_TTL = '15m';
export const REFRESH_TOKEN_TTL = '7d';
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

// Pagination defaults
export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 20;
export const MAX_LIMIT = 100;

// Rate limiting
export const RATE_LIMIT_TTL = 60; // seconds
export const RATE_LIMIT_MAX = 100; // requests per TTL

// Auth rate limiting (stricter)
export const AUTH_RATE_LIMIT_TTL = 60; // seconds
export const AUTH_RATE_LIMIT_MAX = 10; // requests per TTL

// Membership roles
export const ROLES = {
  OWNER: 'owner',
  ADMIN: 'admin',
  MEMBER: 'member',
} as const;

// Permissions
export const PERMISSIONS = {
  ORG_READ: 'org:read',
  ORG_WRITE: 'org:write',
  MEMBER_INVITE: 'member:invite',
  MEMBER_REMOVE: 'member:remove',
  BILLING_MANAGE: 'billing:manage',
  AUDIT_READ: 'audit:read',
} as const;

// Role permissions mapping
export const ROLE_PERMISSIONS: Record<string, string[]> = {
  owner: Object.values(PERMISSIONS),
  admin: [
    PERMISSIONS.ORG_READ,
    PERMISSIONS.ORG_WRITE,
    PERMISSIONS.MEMBER_INVITE,
    PERMISSIONS.MEMBER_REMOVE,
    PERMISSIONS.AUDIT_READ,
  ],
  member: [PERMISSIONS.ORG_READ],
};

// Queue names
export const QUEUES = {
  EMAIL: 'email',
  WEBHOOK_DELIVERY: 'webhook-delivery',
  SYNC: 'sync',
  REPORTS: 'reports',
  USAGE_AGGREGATION: 'usage-aggregation',
} as const;

// Usage metrics
export const USAGE_METRICS = {
  API_CALLS: 'API_CALLS',
  STORAGE_MB: 'STORAGE_MB',
  FILE_UPLOADS: 'FILE_UPLOADS',
  EMAILS_SENT: 'EMAILS_SENT',
  WEBHOOK_CALLS: 'WEBHOOK_CALLS',
} as const;

// Job retry settings
export const JOB_RETRY = {
  MAX_ATTEMPTS: 3,
  BACKOFF_TYPE: 'exponential' as const,
  BACKOFF_DELAY: 1000, // ms
};

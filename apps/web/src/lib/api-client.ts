/**
 * Typed API Client for SaaS Platform
 * Auto-generated types from @saas/contracts
 */

import type {
  RegisterRequest,
  RegisterResponse,
  LoginRequest,
  AuthTokensResponse,
  RefreshRequest,
  LogoutRequest,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  VerifyEmailRequest,
  UserProfile,
} from '@saas/contracts/auth';

import type {
  CreateOrgRequest,
  OrgResponse,
  UpdateOrgRequest,
  InviteMemberRequest,
  InviteResponse,
  AcceptInviteRequest,
  MembershipResponse,
  UpdateMemberRoleRequest,
} from '@saas/contracts/org';

import type {
  CreateCheckoutRequest,
  CheckoutSessionResponse,
  BillingPortalRequest,
  BillingPortalResponse,
  SubscriptionResponse,
  InvoiceResponse,
  UsageResponse,
} from '@saas/contracts/billing';

// Re-export types for convenience
export type {
  RegisterRequest,
  RegisterResponse,
  LoginRequest,
  AuthTokensResponse,
  RefreshRequest,
  LogoutRequest,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  VerifyEmailRequest,
  UserProfile,
  CreateOrgRequest,
  OrgResponse,
  UpdateOrgRequest,
  InviteMemberRequest,
  InviteResponse,
  AcceptInviteRequest,
  MembershipResponse,
  UpdateMemberRoleRequest,
  CreateCheckoutRequest,
  CheckoutSessionResponse,
  BillingPortalRequest,
  BillingPortalResponse,
  SubscriptionResponse,
  InvoiceResponse,
  UsageResponse,
};

export interface ApiClientConfig {
  baseUrl: string;
  getAccessToken?: () => string | null;
  onUnauthorized?: () => void;
}

export interface ApiError {
  message: string;
  statusCode: number;
  error?: string;
}

export class ApiClientError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public error?: string
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

type RequestOptions = {
  headers?: Record<string, string>;
  signal?: AbortSignal;
};

export function createApiClient(config: ApiClientConfig) {
  const { baseUrl, getAccessToken, onUnauthorized } = config;

  async function request<T>(
    method: string,
    path: string,
    body?: unknown,
    options?: RequestOptions
  ): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...options?.headers,
    };

    const token = getAccessToken?.();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: options?.signal,
      credentials: 'include',
    });

    if (!response.ok) {
      if (response.status === 401) {
        onUnauthorized?.();
      }

      const errorData = (await response.json().catch(() => ({}))) as ApiError;
      throw new ApiClientError(
        response.status,
        errorData.message || 'Request failed',
        errorData.error
      );
    }

    // Handle 204 No Content
    if (response.status === 204) {
      return undefined as T;
    }

    return response.json() as Promise<T>;
  }

  return {
    // ============ AUTH ============
    auth: {
      register(data: RegisterRequest, options?: RequestOptions) {
        return request<RegisterResponse>('POST', '/v1/auth/register', data, options);
      },

      login(data: LoginRequest, options?: RequestOptions) {
        return request<AuthTokensResponse>('POST', '/v1/auth/login', data, options);
      },

      refresh(data: RefreshRequest, options?: RequestOptions) {
        return request<AuthTokensResponse>('POST', '/v1/auth/refresh', data, options);
      },

      logout(data?: LogoutRequest, options?: RequestOptions) {
        return request<void>('POST', '/v1/auth/logout', data, options);
      },

      forgotPassword(data: ForgotPasswordRequest, options?: RequestOptions) {
        return request<{ message: string }>('POST', '/v1/auth/forgot-password', data, options);
      },

      resetPassword(data: ResetPasswordRequest, options?: RequestOptions) {
        return request<{ message: string }>('POST', '/v1/auth/reset-password', data, options);
      },

      verifyEmail(data: VerifyEmailRequest, options?: RequestOptions) {
        return request<{ message: string }>('POST', '/v1/auth/verify-email', data, options);
      },

      me(options?: RequestOptions) {
        return request<UserProfile>('GET', '/v1/auth/me', undefined, options);
      },

      updateProfile(data: { name?: string }, options?: RequestOptions) {
        return request<UserProfile>('PATCH', '/v1/auth/me', data, options);
      },

      changePassword(data: { currentPassword: string; newPassword: string }, options?: RequestOptions) {
        return request<{ message: string }>('POST', '/v1/auth/change-password', data, options);
      },
    },

    // ============ ORGS ============
    orgs: {
      create(data: CreateOrgRequest, options?: RequestOptions) {
        return request<OrgResponse>('POST', '/v1/orgs', data, options);
      },

      list(options?: RequestOptions) {
        return request<OrgResponse[]>('GET', '/v1/orgs/me', undefined, options);
      },

      get(orgId: string, options?: RequestOptions) {
        return request<OrgResponse>('GET', `/v1/orgs/${orgId}`, undefined, options);
      },

      update(orgId: string, data: UpdateOrgRequest, options?: RequestOptions) {
        return request<OrgResponse>('PATCH', `/v1/orgs/${orgId}`, data, options);
      },

      delete(orgId: string, options?: RequestOptions) {
        return request<void>('DELETE', `/v1/orgs/${orgId}`, undefined, options);
      },

      listMembers(orgId: string, options?: RequestOptions) {
        return request<MembershipResponse[]>('GET', `/v1/orgs/${orgId}/members`, undefined, options);
      },

      updateMemberRole(orgId: string, userId: string, data: UpdateMemberRoleRequest, options?: RequestOptions) {
        return request<MembershipResponse>('PATCH', `/v1/orgs/${orgId}/members/${userId}`, data, options);
      },

      removeMember(orgId: string, userId: string, options?: RequestOptions) {
        return request<void>('DELETE', `/v1/orgs/${orgId}/members/${userId}`, undefined, options);
      },
    },

    // Invites
    invites: {
      create(orgId: string, data: InviteMemberRequest, options?: RequestOptions) {
        return request<InviteResponse>('POST', `/v1/orgs/${orgId}/invites`, data, options);
      },

      list(orgId: string, options?: RequestOptions) {
        return request<InviteResponse[]>('GET', `/v1/orgs/${orgId}/invites`, undefined, options);
      },

      cancel(orgId: string, inviteId: string, options?: RequestOptions) {
        return request<void>('DELETE', `/v1/orgs/${orgId}/invites/${inviteId}`, undefined, options);
      },

      accept(data: AcceptInviteRequest, options?: RequestOptions) {
        return request<MembershipResponse>('POST', `/v1/invites/${data.token}/accept`, undefined, options);
      },

      get(token: string, options?: RequestOptions) {
        return request<InviteResponse>('GET', `/v1/invites/${token}`, undefined, options);
      },
    },

    // ============ BILLING ============
    billing: {
      createCheckout(orgId: string, data: CreateCheckoutRequest, options?: RequestOptions) {
        return request<CheckoutSessionResponse>('POST', `/v1/orgs/${orgId}/billing/checkout`, data, options);
      },

      createPortal(orgId: string, data?: BillingPortalRequest, options?: RequestOptions) {
        return request<BillingPortalResponse>('POST', `/v1/orgs/${orgId}/billing/portal`, data, options);
      },

      getSubscription(orgId: string, options?: RequestOptions) {
        return request<SubscriptionResponse>('GET', `/v1/orgs/${orgId}/billing/subscription`, undefined, options);
      },

      getInvoices(orgId: string, options?: RequestOptions) {
        return request<InvoiceResponse[]>('GET', `/v1/orgs/${orgId}/billing/invoices`, undefined, options);
      },

      getUsage(orgId: string, options?: RequestOptions) {
        return request<UsageResponse[]>('GET', `/v1/orgs/${orgId}/billing/usage`, undefined, options);
      },
    },

    // ============ AUDIT ============
    audit: {
      list(
        orgId: string,
        query?: {
          actorUserId?: string;
          action?: string;
          from?: string;
          to?: string;
          limit?: number;
          offset?: number;
        },
        options?: RequestOptions
      ) {
        const params = new URLSearchParams();
        if (query?.actorUserId) params.append('actorUserId', query.actorUserId);
        if (query?.action) params.append('action', query.action);
        if (query?.from) params.append('from', query.from);
        if (query?.to) params.append('to', query.to);
        if (query?.limit) params.append('limit', String(query.limit));
        if (query?.offset) params.append('offset', String(query.offset));
        const queryString = params.toString();
        const path = `/v1/orgs/${orgId}/audit${queryString ? `?${queryString}` : ''}`;
        return request<AuditLogListResponse>('GET', path, undefined, options);
      },
    },
  };
}

// Audit types
export interface AuditLog {
  id: string;
  orgId: string | null;
  actorUserId: string;
  actorEmail?: string;
  action: string;
  targetType: string | null;
  targetId: string | null;
  metadata: Record<string, unknown> | null;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
}

export interface AuditLogListResponse {
  items: AuditLog[];
  total: number;
  limit: number;
  offset: number;
}

// Default client instance (to be configured in app)
export type ApiClient = ReturnType<typeof createApiClient>;

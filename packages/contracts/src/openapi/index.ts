import { z } from 'zod';
import { extendZodWithOpenApi, OpenAPIRegistry, OpenApiGeneratorV31 } from '@asteasolutions/zod-to-openapi';

// Extend Zod with OpenAPI support
extendZodWithOpenApi(z);

// Import all schemas
import {
  registerSchema,
  loginSchema,
  authTokensSchema,
  refreshSchema,
  logoutSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  userProfileSchema,
} from '../auth/index.js';

import {
  createOrgSchema,
  updateOrgSchema,
  orgResponseSchema,
  inviteMemberSchema,
  inviteResponseSchema,
  acceptInviteSchema,
  membershipResponseSchema,
  updateMemberRoleSchema,
} from '../org/index.js';

import {
  createCheckoutSchema,
  checkoutSessionResponseSchema,
  billingPortalRequestSchema,
  billingPortalResponseSchema,
  subscriptionResponseSchema,
  invoiceResponseSchema,
  usageResponseSchema,
} from '../billing/index.js';

// Create registry
const registry = new OpenAPIRegistry();

// ========== AUTH SCHEMAS ==========
registry.register('RegisterRequest', registerSchema.openapi('RegisterRequest'));
registry.register('LoginRequest', loginSchema.openapi('LoginRequest'));
registry.register('AuthTokensResponse', authTokensSchema.openapi('AuthTokensResponse'));
registry.register('RefreshRequest', refreshSchema.openapi('RefreshRequest'));
registry.register('LogoutRequest', logoutSchema.openapi('LogoutRequest'));
registry.register('ForgotPasswordRequest', forgotPasswordSchema.openapi('ForgotPasswordRequest'));
registry.register('ResetPasswordRequest', resetPasswordSchema.openapi('ResetPasswordRequest'));
registry.register('VerifyEmailRequest', verifyEmailSchema.openapi('VerifyEmailRequest'));
registry.register('UserProfile', userProfileSchema.openapi('UserProfile'));

// ========== ORG SCHEMAS ==========
registry.register('CreateOrgRequest', createOrgSchema.openapi('CreateOrgRequest'));
registry.register('UpdateOrgRequest', updateOrgSchema.openapi('UpdateOrgRequest'));
registry.register('OrgResponse', orgResponseSchema.openapi('OrgResponse'));
registry.register('InviteMemberRequest', inviteMemberSchema.openapi('InviteMemberRequest'));
registry.register('InviteResponse', inviteResponseSchema.openapi('InviteResponse'));
registry.register('AcceptInviteRequest', acceptInviteSchema.openapi('AcceptInviteRequest'));
registry.register('MembershipResponse', membershipResponseSchema.openapi('MembershipResponse'));
registry.register('UpdateMemberRoleRequest', updateMemberRoleSchema.openapi('UpdateMemberRoleRequest'));

// ========== BILLING SCHEMAS ==========
registry.register('CreateCheckoutRequest', createCheckoutSchema.openapi('CreateCheckoutRequest'));
registry.register('CheckoutSessionResponse', checkoutSessionResponseSchema.openapi('CheckoutSessionResponse'));
registry.register('BillingPortalRequest', billingPortalRequestSchema.openapi('BillingPortalRequest'));
registry.register('BillingPortalResponse', billingPortalResponseSchema.openapi('BillingPortalResponse'));
registry.register('SubscriptionResponse', subscriptionResponseSchema.openapi('SubscriptionResponse'));
registry.register('InvoiceResponse', invoiceResponseSchema.openapi('InvoiceResponse'));
registry.register('UsageResponse', usageResponseSchema.openapi('UsageResponse'));

// ========== AUTH PATHS ==========
registry.registerPath({
  method: 'post',
  path: '/api/v1/auth/register',
  tags: ['Auth'],
  summary: 'Register a new user',
  request: {
    body: {
      content: {
        'application/json': {
          schema: registerSchema,
        },
      },
    },
  },
  responses: {
    201: {
      description: 'User registered successfully',
      content: {
        'application/json': {
          schema: z.object({
            user: z.object({ id: z.string(), email: z.string() }),
            message: z.string(),
          }),
        },
      },
    },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/auth/login',
  tags: ['Auth'],
  summary: 'Login user',
  request: {
    body: {
      content: {
        'application/json': {
          schema: loginSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Login successful',
      content: {
        'application/json': {
          schema: authTokensSchema,
        },
      },
    },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/auth/refresh',
  tags: ['Auth'],
  summary: 'Refresh access token',
  request: {
    body: {
      content: {
        'application/json': {
          schema: refreshSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Token refreshed',
      content: {
        'application/json': {
          schema: authTokensSchema,
        },
      },
    },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/auth/logout',
  tags: ['Auth'],
  summary: 'Logout user',
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: logoutSchema,
        },
      },
    },
  },
  responses: {
    204: {
      description: 'Logged out successfully',
    },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/auth/forgot-password',
  tags: ['Auth'],
  summary: 'Request password reset',
  request: {
    body: {
      content: {
        'application/json': {
          schema: forgotPasswordSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Reset email sent',
      content: {
        'application/json': {
          schema: z.object({ message: z.string() }),
        },
      },
    },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/auth/reset-password',
  tags: ['Auth'],
  summary: 'Reset password with token',
  request: {
    body: {
      content: {
        'application/json': {
          schema: resetPasswordSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Password reset successfully',
      content: {
        'application/json': {
          schema: z.object({ message: z.string() }),
        },
      },
    },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/auth/verify-email',
  tags: ['Auth'],
  summary: 'Verify email with token',
  request: {
    body: {
      content: {
        'application/json': {
          schema: verifyEmailSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Email verified',
      content: {
        'application/json': {
          schema: z.object({ message: z.string() }),
        },
      },
    },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/auth/me',
  tags: ['Auth'],
  summary: 'Get current user profile',
  security: [{ bearerAuth: [] }],
  responses: {
    200: {
      description: 'User profile',
      content: {
        'application/json': {
          schema: userProfileSchema,
        },
      },
    },
  },
});

// ========== ORG PATHS ==========
registry.registerPath({
  method: 'post',
  path: '/api/v1/orgs',
  tags: ['Organizations'],
  summary: 'Create a new organization',
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: createOrgSchema,
        },
      },
    },
  },
  responses: {
    201: {
      description: 'Organization created',
      content: {
        'application/json': {
          schema: orgResponseSchema,
        },
      },
    },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/orgs/me',
  tags: ['Organizations'],
  summary: 'List user organizations',
  security: [{ bearerAuth: [] }],
  responses: {
    200: {
      description: 'List of organizations',
      content: {
        'application/json': {
          schema: z.array(orgResponseSchema),
        },
      },
    },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/orgs/{orgId}',
  tags: ['Organizations'],
  summary: 'Get organization details',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({
      orgId: z.string().uuid(),
    }),
  },
  responses: {
    200: {
      description: 'Organization details',
      content: {
        'application/json': {
          schema: orgResponseSchema,
        },
      },
    },
  },
});

registry.registerPath({
  method: 'patch',
  path: '/api/v1/orgs/{orgId}',
  tags: ['Organizations'],
  summary: 'Update organization',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({
      orgId: z.string().uuid(),
    }),
    body: {
      content: {
        'application/json': {
          schema: updateOrgSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Organization updated',
      content: {
        'application/json': {
          schema: orgResponseSchema,
        },
      },
    },
  },
});

registry.registerPath({
  method: 'delete',
  path: '/api/v1/orgs/{orgId}',
  tags: ['Organizations'],
  summary: 'Delete organization',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({
      orgId: z.string().uuid(),
    }),
  },
  responses: {
    204: {
      description: 'Organization deleted',
    },
  },
});

// Members
registry.registerPath({
  method: 'get',
  path: '/api/v1/orgs/{orgId}/members',
  tags: ['Members'],
  summary: 'List organization members',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({
      orgId: z.string().uuid(),
    }),
  },
  responses: {
    200: {
      description: 'List of members',
      content: {
        'application/json': {
          schema: z.array(membershipResponseSchema),
        },
      },
    },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/orgs/{orgId}/invites',
  tags: ['Invites'],
  summary: 'Invite a member to organization',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({
      orgId: z.string().uuid(),
    }),
    body: {
      content: {
        'application/json': {
          schema: inviteMemberSchema,
        },
      },
    },
  },
  responses: {
    201: {
      description: 'Invite sent',
      content: {
        'application/json': {
          schema: inviteResponseSchema,
        },
      },
    },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/invites/{token}/accept',
  tags: ['Invites'],
  summary: 'Accept an invitation',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({
      token: z.string(),
    }),
  },
  responses: {
    200: {
      description: 'Invite accepted',
      content: {
        'application/json': {
          schema: membershipResponseSchema,
        },
      },
    },
  },
});

// ========== BILLING PATHS ==========
registry.registerPath({
  method: 'post',
  path: '/api/v1/orgs/{orgId}/billing/checkout',
  tags: ['Billing'],
  summary: 'Create checkout session',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({
      orgId: z.string().uuid(),
    }),
    body: {
      content: {
        'application/json': {
          schema: createCheckoutSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Checkout session created',
      content: {
        'application/json': {
          schema: checkoutSessionResponseSchema,
        },
      },
    },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/orgs/{orgId}/billing/portal',
  tags: ['Billing'],
  summary: 'Create billing portal session',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({
      orgId: z.string().uuid(),
    }),
    body: {
      content: {
        'application/json': {
          schema: billingPortalRequestSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Portal session created',
      content: {
        'application/json': {
          schema: billingPortalResponseSchema,
        },
      },
    },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/orgs/{orgId}/billing/subscription',
  tags: ['Billing'],
  summary: 'Get subscription details',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({
      orgId: z.string().uuid(),
    }),
  },
  responses: {
    200: {
      description: 'Subscription details',
      content: {
        'application/json': {
          schema: subscriptionResponseSchema,
        },
      },
    },
  },
});

// Generate OpenAPI document
export function generateOpenAPISpec() {
  const generator = new OpenApiGeneratorV31(registry.definitions);

  return generator.generateDocument({
    openapi: '3.1.0',
    info: {
      title: 'SaaS Platform API',
      version: '1.0.0',
      description: 'API for SaaS Platform with Auth, Organizations, and Billing',
    },
    servers: [
      {
        url: 'http://localhost:3001',
        description: 'Local development server',
      },
    ],
    security: [],
    tags: [
      { name: 'Auth', description: 'Authentication endpoints' },
      { name: 'Organizations', description: 'Organization management' },
      { name: 'Members', description: 'Member management' },
      { name: 'Invites', description: 'Invitation management' },
      { name: 'Billing', description: 'Billing and subscription management' },
    ],
  });
}

export { registry };

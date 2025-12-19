import { generateOpenAPISpec } from '../src/openapi/index.js';

describe('OpenAPI Contract Tests', () => {
  const spec = generateOpenAPISpec();

  describe('API Specification Snapshot', () => {
    it('should match the OpenAPI specification snapshot', () => {
      // Snapshot test ensures API contracts don't change unexpectedly
      expect(spec).toMatchSnapshot();
    });
  });

  describe('Schema Validation', () => {
    it('should have valid OpenAPI version', () => {
      expect(spec.openapi).toBe('3.1.0');
    });

    it('should have API info', () => {
      expect(spec.info).toBeDefined();
      expect(spec.info.title).toBe('SaaS Platform API');
      expect(spec.info.version).toBe('1.0.0');
    });

    it('should have server configuration', () => {
      expect(spec.servers).toBeDefined();
      expect(spec.servers!.length).toBeGreaterThan(0);
    });

    it('should have required tags', () => {
      expect(spec.tags).toBeDefined();
      const tagNames = spec.tags!.map((t: { name: string }) => t.name);
      expect(tagNames).toContain('Auth');
      expect(tagNames).toContain('Organizations');
      expect(tagNames).toContain('Members');
      expect(tagNames).toContain('Billing');
    });
  });

  describe('Auth Endpoints', () => {
    it('should have POST /api/v1/auth/register', () => {
      expect(spec.paths['/api/v1/auth/register']).toBeDefined();
      expect(spec.paths['/api/v1/auth/register'].post).toBeDefined();
    });

    it('should have POST /api/v1/auth/login', () => {
      expect(spec.paths['/api/v1/auth/login']).toBeDefined();
      expect(spec.paths['/api/v1/auth/login'].post).toBeDefined();
    });

    it('should have POST /api/v1/auth/refresh', () => {
      expect(spec.paths['/api/v1/auth/refresh']).toBeDefined();
      expect(spec.paths['/api/v1/auth/refresh'].post).toBeDefined();
    });

    it('should have POST /api/v1/auth/logout', () => {
      expect(spec.paths['/api/v1/auth/logout']).toBeDefined();
      expect(spec.paths['/api/v1/auth/logout'].post).toBeDefined();
    });

    it('should have GET /api/v1/auth/me', () => {
      expect(spec.paths['/api/v1/auth/me']).toBeDefined();
      expect(spec.paths['/api/v1/auth/me'].get).toBeDefined();
    });

    it('should have POST /api/v1/auth/forgot-password', () => {
      expect(spec.paths['/api/v1/auth/forgot-password']).toBeDefined();
      expect(spec.paths['/api/v1/auth/forgot-password'].post).toBeDefined();
    });

    it('should have POST /api/v1/auth/reset-password', () => {
      expect(spec.paths['/api/v1/auth/reset-password']).toBeDefined();
      expect(spec.paths['/api/v1/auth/reset-password'].post).toBeDefined();
    });

    it('should have POST /api/v1/auth/verify-email', () => {
      expect(spec.paths['/api/v1/auth/verify-email']).toBeDefined();
      expect(spec.paths['/api/v1/auth/verify-email'].post).toBeDefined();
    });
  });

  describe('Organization Endpoints', () => {
    it('should have POST /api/v1/orgs', () => {
      expect(spec.paths['/api/v1/orgs']).toBeDefined();
      expect(spec.paths['/api/v1/orgs'].post).toBeDefined();
    });

    it('should have GET /api/v1/orgs/me', () => {
      expect(spec.paths['/api/v1/orgs/me']).toBeDefined();
      expect(spec.paths['/api/v1/orgs/me'].get).toBeDefined();
    });

    it('should have GET /api/v1/orgs/{orgId}', () => {
      expect(spec.paths['/api/v1/orgs/{orgId}']).toBeDefined();
      expect(spec.paths['/api/v1/orgs/{orgId}'].get).toBeDefined();
    });

    it('should have PATCH /api/v1/orgs/{orgId}', () => {
      expect(spec.paths['/api/v1/orgs/{orgId}']).toBeDefined();
      expect(spec.paths['/api/v1/orgs/{orgId}'].patch).toBeDefined();
    });

    it('should have DELETE /api/v1/orgs/{orgId}', () => {
      expect(spec.paths['/api/v1/orgs/{orgId}']).toBeDefined();
      expect(spec.paths['/api/v1/orgs/{orgId}'].delete).toBeDefined();
    });
  });

  describe('Member Endpoints', () => {
    it('should have GET /api/v1/orgs/{orgId}/members', () => {
      expect(spec.paths['/api/v1/orgs/{orgId}/members']).toBeDefined();
      expect(spec.paths['/api/v1/orgs/{orgId}/members'].get).toBeDefined();
    });

    it('should have POST /api/v1/orgs/{orgId}/invites', () => {
      expect(spec.paths['/api/v1/orgs/{orgId}/invites']).toBeDefined();
      expect(spec.paths['/api/v1/orgs/{orgId}/invites'].post).toBeDefined();
    });

    it('should have POST /api/v1/invites/{token}/accept', () => {
      expect(spec.paths['/api/v1/invites/{token}/accept']).toBeDefined();
      expect(spec.paths['/api/v1/invites/{token}/accept'].post).toBeDefined();
    });
  });

  describe('Billing Endpoints', () => {
    it('should have POST /api/v1/orgs/{orgId}/billing/checkout', () => {
      expect(spec.paths['/api/v1/orgs/{orgId}/billing/checkout']).toBeDefined();
      expect(spec.paths['/api/v1/orgs/{orgId}/billing/checkout'].post).toBeDefined();
    });

    it('should have POST /api/v1/orgs/{orgId}/billing/portal', () => {
      expect(spec.paths['/api/v1/orgs/{orgId}/billing/portal']).toBeDefined();
      expect(spec.paths['/api/v1/orgs/{orgId}/billing/portal'].post).toBeDefined();
    });

    it('should have GET /api/v1/orgs/{orgId}/billing/subscription', () => {
      expect(spec.paths['/api/v1/orgs/{orgId}/billing/subscription']).toBeDefined();
      expect(spec.paths['/api/v1/orgs/{orgId}/billing/subscription'].get).toBeDefined();
    });
  });

  describe('Security Definitions', () => {
    it('should require bearer auth for protected endpoints', () => {
      const logoutEndpoint = spec.paths['/api/v1/auth/logout'].post;
      expect(logoutEndpoint.security).toBeDefined();
      expect(logoutEndpoint.security).toContainEqual({ bearerAuth: [] });
    });

    it('should require auth for organization endpoints', () => {
      const createOrgEndpoint = spec.paths['/api/v1/orgs'].post;
      expect(createOrgEndpoint.security).toBeDefined();
      expect(createOrgEndpoint.security).toContainEqual({ bearerAuth: [] });
    });

    it('public auth endpoints should not require security', () => {
      const loginEndpoint = spec.paths['/api/v1/auth/login'].post;
      expect(loginEndpoint.security).toBeUndefined();

      const registerEndpoint = spec.paths['/api/v1/auth/register'].post;
      expect(registerEndpoint.security).toBeUndefined();
    });
  });

  describe('Request/Response Schemas', () => {
    it('should have proper request body for register endpoint', () => {
      const registerEndpoint = spec.paths['/api/v1/auth/register'].post;
      expect(registerEndpoint.requestBody).toBeDefined();
      expect(registerEndpoint.requestBody.content['application/json']).toBeDefined();
    });

    it('should have proper response for login endpoint', () => {
      const loginEndpoint = spec.paths['/api/v1/auth/login'].post;
      expect(loginEndpoint.responses['200']).toBeDefined();
      expect(loginEndpoint.responses['200'].content['application/json']).toBeDefined();
    });

    it('should have 201 response for create endpoints', () => {
      const createOrgEndpoint = spec.paths['/api/v1/orgs'].post;
      expect(createOrgEndpoint.responses['201']).toBeDefined();
    });

    it('should have 204 response for delete endpoints', () => {
      const deleteOrgEndpoint = spec.paths['/api/v1/orgs/{orgId}'].delete;
      expect(deleteOrgEndpoint.responses['204']).toBeDefined();
    });
  });

  describe('Components', () => {
    it('should have schema components registered', () => {
      expect(spec.components).toBeDefined();
      expect(spec.components.schemas).toBeDefined();
    });

    it('should have auth-related schemas', () => {
      const schemas = spec.components.schemas;
      expect(schemas['RegisterRequest']).toBeDefined();
      expect(schemas['LoginRequest']).toBeDefined();
      expect(schemas['AuthTokensResponse']).toBeDefined();
    });

    it('should have org-related schemas', () => {
      const schemas = spec.components.schemas;
      expect(schemas['CreateOrgRequest']).toBeDefined();
      expect(schemas['OrgResponse']).toBeDefined();
      expect(schemas['InviteMemberRequest']).toBeDefined();
    });

    it('should have billing-related schemas', () => {
      const schemas = spec.components.schemas;
      expect(schemas['CreateCheckoutRequest']).toBeDefined();
      expect(schemas['SubscriptionResponse']).toBeDefined();
    });
  });
});

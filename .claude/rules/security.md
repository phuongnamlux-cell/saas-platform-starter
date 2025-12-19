# Security Rules

## Authentication

- Use Better-Auth for session management
- JWT tokens for API authentication
- Secure cookie settings in production
- Implement rate limiting on auth endpoints

## Authorization

- Check permissions at service layer
- Use role-based access control (RBAC)
- Validate resource ownership before access
- Log authorization failures

## Input Validation

- Validate all user inputs with Zod
- Sanitize HTML content
- Limit file upload sizes and types
- Validate URL parameters

## Secrets Management

- Never commit secrets to git
- Use environment variables
- Rotate secrets regularly
- Use different secrets per environment

## Common Vulnerabilities

- Prevent SQL injection (use Prisma's parameterized queries)
- Prevent XSS (sanitize user content)
- Prevent CSRF (use tokens)
- Prevent SSRF (validate URLs)

## Audit Logging

- Log authentication events
- Log authorization failures
- Log data modifications
- Include actor, action, resource, timestamp

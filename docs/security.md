# Security Documentation

## Authentication

### JWT Token Strategy

**Access Token**
- Short-lived (15 minutes default)
- Stored in memory (not localStorage)
- Used for API authentication
- Contains: userId, email

**Refresh Token**
- Long-lived (7 days default)
- Stored as httpOnly, Secure, SameSite=Strict cookie
- Hashed (argon2) before storing in database
- Bound to device (device_id, IP, user_agent)

### Token Rotation

1. On each `/refresh` call:
   - Old refresh token is revoked
   - New refresh token issued
   - Reuse of revoked token triggers full session invalidation

### Password Security

- Minimum 8 characters
- Hashed with argon2id
- All sessions invalidated on password change

## Authorization (RBAC)

### Roles

| Role | Description |
|------|-------------|
| `owner` | Full org access, can delete org |
| `admin` | Manage members, billing, settings |
| `member` | Read-only org access |

### Permissions

| Permission | Owner | Admin | Member |
|------------|-------|-------|--------|
| `org:read` | Yes | Yes | Yes |
| `org:write` | Yes | Yes | No |
| `member:invite` | Yes | Yes | No |
| `member:remove` | Yes | Yes | No |
| `billing:manage` | Yes | No | No |
| `audit:read` | Yes | Yes | No |

### Guards

1. **JwtAuthGuard**: Validates access token
2. **OrgContextGuard**: Resolves org from header/param
3. **RbacGuard**: Enforces permission requirements

## API Security

### Rate Limiting

| Endpoint Type | Limit | Window |
|---------------|-------|--------|
| Auth endpoints | 10 requests | 60 seconds |
| General API | 100 requests | 60 seconds |

### Headers (Helmet)

- Content-Security-Policy
- X-Frame-Options: DENY
- X-Content-Type-Options: nosniff
- Referrer-Policy: strict-origin-when-cross-origin

### CORS

- Strict origin validation
- Credentials allowed (for cookies)
- Only configured domains allowed

## Data Protection

### PII Handling

1. **Encryption at Rest**: Database encryption enabled
2. **Encryption in Transit**: TLS/HTTPS only
3. **Log Redaction**: Tokens, passwords, secrets redacted

### Audit Logging

All sensitive actions logged:
- Authentication events
- Org/membership changes
- Billing changes
- Permission changes

Audit log fields:
- Actor (user_id)
- Action type
- Target (type + id)
- IP address
- User agent
- Timestamp

## OAuth Security

### State Parameter

- Random state generated per auth request
- Validated on callback
- Prevents CSRF attacks

### Account Linking

- Only verified OAuth emails can link to existing accounts
- Unverified OAuth emails create new accounts

## Secrets Management

### Development

- Use `.env.local` (gitignored)
- Use weak secrets for local dev only

### Production

- Store in environment variables
- Use secrets manager (AWS Secrets Manager, HashiCorp Vault)
- Rotate secrets quarterly
- Never log secrets

### Secret Requirements

| Secret | Min Length | Rotation |
|--------|------------|----------|
| JWT secrets | 32 chars | Quarterly |
| Admin password | 16 chars | Monthly |
| Stripe keys | N/A | As needed |

## Vulnerability Prevention

### SQL Injection
- Prisma ORM with parameterized queries
- No raw SQL queries

### XSS
- React auto-escapes output
- CSP headers enabled
- httpOnly cookies

### CSRF
- SameSite=Strict cookies
- Origin validation

### Secret Scanning
- Gitleaks in CI pipeline
- Pre-commit hooks available

## Incident Response

### Detection

1. Monitor auth failures
2. Track unusual API patterns
3. Alert on rate limit breaches

### Response Steps

1. **Contain**: Revoke compromised tokens/sessions
2. **Investigate**: Check audit logs
3. **Remediate**: Patch vulnerability
4. **Notify**: Inform affected users if needed

### Token Compromise

```bash
# Revoke all tokens for a user
# Via API or database:
UPDATE refresh_tokens
SET revoked_at = NOW()
WHERE user_id = 'xxx';
```

## Compliance Considerations

### GDPR

- Data export endpoint (planned)
- Account deletion endpoint (planned)
- Consent tracking (implement as needed)

### SOC 2

- Audit logging in place
- Access controls documented
- Encryption enabled

## Security Checklist

### Pre-Production

- [ ] Change all default passwords
- [ ] Generate strong JWT secrets
- [ ] Enable HTTPS only
- [ ] Configure proper CORS origins
- [ ] Enable rate limiting
- [ ] Test OAuth flows
- [ ] Review audit log coverage
- [ ] Run secret scanning
- [ ] Enable dependency scanning

### Ongoing

- [ ] Monitor for CVEs
- [ ] Update dependencies monthly
- [ ] Rotate secrets quarterly
- [ ] Review access logs
- [ ] Test backup restoration

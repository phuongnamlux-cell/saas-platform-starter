# Environment Variables Reference

## Core Configuration

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `NODE_ENV` | No | `development` | Environment: development, test, production |
| `PORT` | No | `4000` | API server port |
| `WEB_URL` | Yes (prod) | `http://localhost:3000` | Frontend URL for CORS |
| `API_URL` | No | `http://localhost:4000` | API URL (for web client) |

## Database

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `DATABASE_URL` | Yes | - | PostgreSQL connection string |

Format: `postgresql://USER:PASSWORD@HOST:PORT/DATABASE`

Example:
```
postgresql://postgres:password@localhost:5432/saas
```

## Redis

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `REDIS_URL` | No | - | Full Redis URL (alternative to host/port) |
| `REDIS_HOST` | No | `localhost` | Redis server host |
| `REDIS_PORT` | No | `6379` | Redis server port |

## Authentication

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `JWT_ACCESS_SECRET` | Yes | - | Secret for signing access tokens (min 32 chars) |
| `JWT_REFRESH_SECRET` | Yes | - | Secret for signing refresh tokens (min 32 chars) |
| `JWT_ACCESS_TTL` | No | `15m` | Access token expiration |
| `JWT_REFRESH_TTL` | No | `7d` | Refresh token expiration |

Generate secrets:
```bash
openssl rand -base64 32
```

## OAuth Providers

### Google

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `GOOGLE_CLIENT_ID` | No | - | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | No | - | Google OAuth client secret |
| `GOOGLE_CALLBACK_URL` | No | `/api/v1/auth/oauth/google/callback` | OAuth callback URL |

### GitHub

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `GITHUB_CLIENT_ID` | No | - | GitHub OAuth client ID |
| `GITHUB_CLIENT_SECRET` | No | - | GitHub OAuth client secret |
| `GITHUB_CALLBACK_URL` | No | `/api/v1/auth/oauth/github/callback` | OAuth callback URL |

## Stripe (Billing)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `STRIPE_SECRET_KEY` | No | - | Stripe API secret key |
| `STRIPE_WEBHOOK_SECRET` | No | - | Stripe webhook signing secret |
| `STRIPE_PUBLISHABLE_KEY` | No | - | Stripe publishable key (frontend) |

## Email (SMTP)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `SMTP_HOST` | No | - | SMTP server host |
| `SMTP_PORT` | No | `587` | SMTP server port |
| `SMTP_USER` | No | - | SMTP username |
| `SMTP_PASS` | No | - | SMTP password |
| `SMTP_FROM` | No | `noreply@example.com` | Default from address |
| `SMTP_SECURE` | No | `false` | Use TLS |

## Observability

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `SENTRY_DSN` | No | - | Sentry error tracking DSN |
| `LOG_LEVEL` | No | `info` | Log level: debug, info, warn, error |

## Admin

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `ADMIN_USER` | No | `admin` | Bull Board admin username |
| `ADMIN_PASSWORD` | Yes (prod) | - | Bull Board admin password |

## Example .env.local

```env
# Database
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/saas

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Auth
JWT_ACCESS_SECRET=development-access-secret-change-in-prod
JWT_REFRESH_SECRET=development-refresh-secret-change-in-prod

# URLs
WEB_URL=http://localhost:3000

# OAuth (optional for local dev)
# GOOGLE_CLIENT_ID=
# GOOGLE_CLIENT_SECRET=
# GITHUB_CLIENT_ID=
# GITHUB_CLIENT_SECRET=

# Stripe (optional for local dev)
# STRIPE_SECRET_KEY=sk_test_xxx
# STRIPE_WEBHOOK_SECRET=whsec_xxx
```

## Security Notes

1. **Never commit secrets** to version control
2. Use different secrets for each environment
3. Rotate secrets periodically
4. Use strong, random values for JWT secrets
5. Store production secrets in a secrets manager

# SaaS Platform - Claude Code Project Memory

## Project Overview

This is a full-featured multi-tenant SaaS platform built with modern TypeScript stack. The platform supports team collaboration, subscription billing via Stripe, usage-based features, and comprehensive audit logging.

## Architecture

```
├── apps/
│   ├── api/          # NestJS REST API (Port 4000)
│   ├── web/          # Next.js 15 frontend (Port 3000)
│   └── worker/       # BullMQ background job processor
├── packages/
│   ├── contracts/    # Shared Zod schemas & OpenAPI spec
│   ├── database/     # Prisma schema & migrations
│   └── shared/       # Shared utilities & configs
├── infra/            # Docker, deployment scripts
└── docs/             # Documentation & runbooks
```

## Tech Stack

- **Runtime**: Node.js 20+ with pnpm workspaces
- **API**: NestJS 11 with Fastify adapter
- **Frontend**: Next.js 15 (App Router), React 19, TailwindCSS, shadcn/ui
- **Database**: PostgreSQL 16 with Prisma ORM
- **Queue**: Redis + BullMQ for background jobs
- **Auth**: Better-Auth with JWT, magic links, OAuth (Google/GitHub)
- **Billing**: Stripe subscriptions with usage-based metering
- **Monitoring**: Sentry for error tracking

## Key Patterns

### API Design
- RESTful endpoints at `/api/v1/*`
- Request validation via Zod schemas from `@saas/contracts`
- OpenAPI spec auto-generated from contracts
- Consistent error responses with error codes

### Multi-tenancy
- Users belong to Organizations via Memberships
- Roles: owner, admin, member
- Tenant isolation via `orgId` in queries
- Invites with email-based onboarding

### Billing
- Stripe Checkout for subscription creation
- Webhook handling for subscription lifecycle
- Usage aggregation worker for metered billing
- Feature gates based on plan limits

### Background Jobs
- Email delivery (verification, password reset, invites)
- Webhook delivery with retry logic
- Usage aggregation (hourly/daily)
- Audit log cleanup

## Important Files

- `packages/database/prisma/schema.prisma` - Database schema
- `packages/contracts/src/openapi.ts` - API contract definitions
- `apps/api/src/main.ts` - API entry point
- `apps/web/src/app/` - Next.js app routes
- `apps/worker/src/main.ts` - Worker entry point

## Development Commands

```bash
# Install dependencies
pnpm install

# Start all services (Docker)
docker-compose up -d

# Run database migrations
pnpm --filter @saas/database db:migrate

# Start development
pnpm dev

# Build all packages
pnpm build

# Run tests
pnpm test

# Type checking
pnpm typecheck

# Linting
pnpm lint
```

## Environment Variables

Key environment variables (see `.env.example` for full list):

- `DATABASE_URL` - PostgreSQL connection string
- `REDIS_URL` - Redis connection string
- `STRIPE_SECRET_KEY` - Stripe API key
- `STRIPE_WEBHOOK_SECRET` - Stripe webhook signing secret
- `BETTER_AUTH_SECRET` - Auth session secret
- `SENTRY_DSN` - Sentry error tracking DSN

## Testing

- **Unit tests**: Jest with ts-jest
- **E2E tests**: Supertest for API endpoints
- **Component tests**: React Testing Library

Run tests:
```bash
pnpm --filter @saas/api test        # API unit tests
pnpm --filter @saas/api test:e2e    # API E2E tests
pnpm --filter @saas/web test        # Web component tests
pnpm --filter @saas/worker test     # Worker tests
pnpm --filter @saas/contracts test  # Contract tests
```

## Deployment

- **VPS**: Docker Compose with Caddy reverse proxy
- **Cloud**: Configurable for AWS/GCP/Azure
- See `docs/deploy-vps.md` for deployment guide

## Troubleshooting

See runbooks in `docs/runbooks/`:
- Database issues: `database-down.md`
- Redis/Queue issues: `redis-down.md`
- Billing issues: `stripe-webhook-failing.md`
- Email issues: `email-delivery-failing.md`

# Architecture Overview

## System Architecture

```
                                    ┌─────────────────┐
                                    │   Web (Next.js) │
                                    │  apps/web       │
                                    └────────┬────────┘
                                             │
                                             │ HTTPS
                                             ▼
┌──────────────────────────────────────────────────────────────────┐
│                         API (NestJS)                              │
│                         apps/api                                  │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐            │
│  │   Auth   │ │   Orgs   │ │ Billing  │ │  Audit   │            │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘            │
└─────────────────────────────┬────────────────────────────────────┘
                              │
              ┌───────────────┼───────────────┐
              │               │               │
              ▼               ▼               ▼
     ┌────────────┐  ┌────────────┐  ┌────────────────┐
     │ PostgreSQL │  │   Redis    │  │ Stripe (ext)   │
     │  Database  │  │   Cache    │  │   Payments     │
     └────────────┘  │   Queues   │  └────────────────┘
                     └──────┬─────┘
                            │
                            ▼
              ┌─────────────────────────┐
              │   Worker (NestJS)       │
              │   apps/worker           │
              │  ┌───────┐ ┌─────────┐ │
              │  │ Email │ │ Webhook │ │
              │  └───────┘ └─────────┘ │
              │  ┌───────┐ ┌─────────┐ │
              │  │Outbox │ │ Usage   │ │
              │  └───────┘ └─────────┘ │
              └─────────────────────────┘
```

## Monorepo Structure

```
saas/
├── apps/
│   ├── api/          # NestJS REST API
│   ├── web/          # Next.js Frontend
│   └── worker/       # NestJS Background Jobs
├── packages/
│   ├── contracts/    # Zod schemas + OpenAPI
│   ├── config/       # Environment configuration
│   ├── db/           # Prisma schema + client
│   ├── logger/       # Pino logger configuration
│   └── shared/       # Shared types, constants, utils
├── infra/
│   └── docker/       # Docker configs
├── docs/             # Documentation
└── scripts/          # Utility scripts
```

## Technology Stack

### Frontend (apps/web)
- **Framework**: Next.js 14 (App Router)
- **Styling**: Tailwind CSS
- **State**: React Context + hooks
- **API Client**: Typed fetch client from contracts

### Backend API (apps/api)
- **Framework**: NestJS
- **Auth**: JWT + Refresh tokens, OAuth (Google/GitHub)
- **Validation**: Zod via class-validator
- **Documentation**: Swagger/OpenAPI
- **Security**: Helmet, CORS, Rate limiting

### Worker (apps/worker)
- **Framework**: NestJS
- **Queue**: BullMQ + Redis
- **Scheduler**: @nestjs/schedule
- **Jobs**: Email, Webhooks, Usage aggregation

### Database & Cache
- **Primary DB**: PostgreSQL
- **ORM**: Prisma
- **Cache/Queue**: Redis

### External Services
- **Payments**: Stripe
- **Email**: Configurable (SMTP/SendGrid/etc)
- **OAuth**: Google, GitHub

## Data Flow

### Authentication Flow
1. User submits credentials
2. API validates and issues JWT access + refresh tokens
3. Access token stored in memory, refresh in httpOnly cookie
4. Token refresh handled transparently by client

### Multi-tenancy (Organizations)
- Users can belong to multiple organizations
- Each org has its own members, billing, audit logs
- RBAC enforced via guards (owner/admin/member roles)

### Background Jobs
1. Events published to outbox table
2. Worker polls outbox and processes events
3. Jobs pushed to Redis queues
4. Processors handle email, webhooks, aggregations

## Security Layers

1. **Transport**: HTTPS only in production
2. **Headers**: Helmet security headers
3. **Rate Limiting**: Throttler on auth endpoints
4. **Auth**: JWT with short-lived access tokens
5. **RBAC**: Permission-based access control
6. **Audit**: All sensitive actions logged
7. **Secrets**: Environment variables, never in code

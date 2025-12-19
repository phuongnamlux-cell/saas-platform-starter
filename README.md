# SaaS Platform Starter 🚀

A production-ready, full-featured multi-tenant SaaS platform built with modern TypeScript stack.

**⏱️ Built in ~3 hours using [Claude Code](https://claude.ai/claude-code) + [CodeGuardian.Studio](https://codeguardian.studio) MCP**

![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)
![NestJS](https://img.shields.io/badge/NestJS-11-red)
![Next.js](https://img.shields.io/badge/Next.js-15-black)
![Prisma](https://img.shields.io/badge/Prisma-6-teal)
![License](https://img.shields.io/badge/License-MIT-green)

## ✨ Features

### 🔐 Authentication
- Email/password with verification
- Magic link login
- OAuth providers (Google, GitHub)
- Session management with Better-Auth

### 👥 Multi-tenancy
- Organizations with team management
- Role-based access control (Owner, Admin, Member)
- Email invitations with accept/reject flow
- Audit logging for compliance

### 💳 Billing & Subscriptions
- Stripe integration (Checkout, Webhooks, Customer Portal)
- Multiple pricing tiers (Free, Pro, Enterprise)
- Usage-based metering
- Upgrade prompts & feature gates

### 📧 Background Jobs
- BullMQ for reliable job processing
- Email delivery (verification, password reset, invites)
- Webhook delivery with retry logic
- Usage aggregation (hourly/daily)

### 🛡️ Production Ready
- Sentry error tracking
- Health check endpoints
- OpenAPI documentation
- Comprehensive test coverage
- Operational runbooks

## 🏗️ Architecture

```
├── apps/
│   ├── api/          # NestJS REST API (Port 4000)
│   ├── web/          # Next.js 15 App Router (Port 3000)
│   └── worker/       # BullMQ background processor
├── packages/
│   ├── contracts/    # Shared Zod schemas & OpenAPI
│   ├── database/     # Prisma schema & migrations
│   └── shared/       # Shared utilities
├── docs/             # Documentation & runbooks
└── infra/            # Docker & deployment configs
```

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| **Runtime** | Node.js 20+, pnpm workspaces |
| **API** | NestJS 11, Fastify, Zod validation |
| **Frontend** | Next.js 15, React 19, TailwindCSS, shadcn/ui |
| **Database** | PostgreSQL 16, Prisma ORM |
| **Queue** | Redis, BullMQ |
| **Auth** | Better-Auth (JWT, OAuth, Magic Links) |
| **Billing** | Stripe (Subscriptions, Metering) |
| **Monitoring** | Sentry |

## 🚀 Quick Start

```bash
# Clone repository
git clone https://github.com/yourusername/saas-platform.git
cd saas-platform

# Install dependencies
pnpm install

# Copy environment variables
cp .env.example .env

# Start infrastructure
docker-compose up -d postgres redis

# Setup database
pnpm --filter @saas/database db:migrate
pnpm --filter @saas/database db:generate

# Build shared packages
pnpm --filter @saas/shared build
pnpm --filter @saas/contracts build

# Start development
pnpm dev
```

📖 See [Quick Start Guide](./docs/quick-start.md) for detailed instructions.

## 📚 Documentation

- [Quick Start](./docs/quick-start.md) - Get up and running
- [Architecture](./docs/architecture.md) - System design overview
- [Local Development](./docs/local-dev.md) - Development setup
- [API Reference](./docs/api-reference.md) - Endpoint documentation
- [Deployment](./docs/deploy-vps.md) - Production deployment
- [Runbooks](./docs/runbooks/) - Operational guides

## 🧪 Testing

```bash
# Run all tests
pnpm test

# Run specific package tests
pnpm --filter @saas/api test
pnpm --filter @saas/web test
pnpm --filter @saas/worker test

# E2E tests
pnpm --filter @saas/api test:e2e
```

## 🤖 Claude Code Integration

This project includes Claude Code configuration for AI-assisted development:

```
.claude/
├── settings.json     # Team permissions
├── commands/         # Custom slash commands
│   ├── build.md
│   ├── test.md
│   ├── typecheck.md
│   └── dev-setup.md
└── rules/            # Project guidelines
    ├── typescript.md
    ├── testing.md
    ├── api-design.md
    └── security.md
```

**Available Commands:**
- `/build` - Build all packages
- `/test` - Run test suite
- `/typecheck` - TypeScript checking
- `/db-migrate` - Database migrations
- `/dev-setup` - Setup from scratch

## 📋 Checklist Completion

Built following a comprehensive 167-item checklist:

- ✅ Authentication & Authorization
- ✅ Multi-tenant Organizations
- ✅ Stripe Billing Integration
- ✅ Background Job Processing
- ✅ Email Delivery System
- ✅ Audit Logging
- ✅ Admin Dashboard
- ✅ API Documentation
- ✅ Test Coverage
- ✅ Error Tracking
- ✅ Operational Runbooks

## 🙏 Credits

- Built with [Claude Code](https://claude.ai/claude-code) - Anthropic's AI coding assistant
- Enhanced with [CodeGuardian.Studio](https://codeguardian.studio) MCP server
- UI components from [shadcn/ui](https://ui.shadcn.com)

## 📄 License

MIT License - feel free to use this as a starting point for your SaaS!

---

**⭐ Star this repo if you find it useful!**

Made with ❤️ and AI assistance

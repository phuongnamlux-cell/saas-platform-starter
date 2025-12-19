# Local Development Guide

## Prerequisites

- Node.js 20+
- pnpm 9+
- Docker & Docker Compose
- Git

## Quick Start

### 1. Clone and Install

```bash
git clone <repo-url>
cd saas
pnpm install
```

### 2. Start Infrastructure

```bash
# Start PostgreSQL, Redis, Mailhog
docker compose -f infra/docker/docker-compose.yml up -d
```

### 3. Setup Environment

```bash
# Copy environment template
cp .env.example .env.local

# Edit .env.local with your settings
```

Required environment variables:
```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/saas
REDIS_HOST=localhost
REDIS_PORT=6379
JWT_ACCESS_SECRET=your-access-secret-min-32-chars
JWT_REFRESH_SECRET=your-refresh-secret-min-32-chars
```

### 4. Initialize Database

```bash
# Generate Prisma client
pnpm db:generate

# Run migrations
pnpm db:migrate

# Seed initial data (optional)
pnpm db:seed
```

### 5. Start Development Servers

```bash
# Start all apps in parallel
pnpm dev

# Or start individually:
pnpm --filter @saas/api dev      # API on port 4000
pnpm --filter @saas/web dev      # Web on port 3000
pnpm --filter @saas/worker dev   # Worker
```

## Available Scripts

### Root Commands

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start all apps in dev mode |
| `pnpm build` | Build all apps |
| `pnpm lint` | Lint all packages |
| `pnpm typecheck` | Run TypeScript checks |
| `pnpm test` | Run all tests |
| `pnpm format` | Format code with Prettier |

### Database Commands

| Command | Description |
|---------|-------------|
| `pnpm db:generate` | Generate Prisma client |
| `pnpm db:migrate` | Run migrations |
| `pnpm db:push` | Push schema (dev only) |
| `pnpm db:seed` | Seed database |
| `pnpm db:studio` | Open Prisma Studio |

## Services

### API Server
- URL: http://localhost:4000
- Swagger: http://localhost:4000/docs
- Bull Board: http://localhost:4000/admin/queues

### Web App
- URL: http://localhost:3000

### Mailhog (Dev Email)
- URL: http://localhost:8025
- Catches all outgoing emails in development

### PostgreSQL
- Port: 5432
- User: postgres
- Password: postgres
- Database: saas

### Redis
- Port: 6379

## Troubleshooting

### Port Already in Use
```bash
# Find process using port
lsof -i :4000
# Kill if needed
kill -9 <PID>
```

### Database Connection Failed
```bash
# Check Docker containers
docker compose -f infra/docker/docker-compose.yml ps

# View logs
docker compose -f infra/docker/docker-compose.yml logs postgres
```

### Prisma Client Out of Sync
```bash
pnpm db:generate
```

### Clear Cache
```bash
# Clear Turbo cache
rm -rf .turbo node_modules/.cache

# Clear Redis
docker compose -f infra/docker/docker-compose.yml exec redis redis-cli FLUSHALL
```

## IDE Setup

### VSCode Extensions
- ESLint
- Prettier
- Tailwind CSS IntelliSense
- Prisma

### Recommended Settings
```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "typescript.preferences.importModuleSpecifier": "relative"
}
```

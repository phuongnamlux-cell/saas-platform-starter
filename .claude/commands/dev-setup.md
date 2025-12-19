# Development Setup

Set up the development environment from scratch.

## Steps

1. Check prerequisites:
   - Node.js 20+
   - pnpm 9+
   - Docker and Docker Compose

2. Install dependencies:
   ```bash
   pnpm install
   ```

3. Copy environment file if not exists:
   ```bash
   cp .env.example .env
   ```

4. Start infrastructure services:
   ```bash
   docker-compose up -d postgres redis
   ```

5. Wait for services to be healthy:
   ```bash
   docker-compose ps
   ```

6. Run database migrations:
   ```bash
   pnpm --filter @saas/database prisma migrate dev
   ```

7. Generate Prisma client:
   ```bash
   pnpm --filter @saas/database prisma generate
   ```

8. Build shared packages:
   ```bash
   pnpm --filter @saas/shared build
   pnpm --filter @saas/contracts build
   ```

9. Report setup status and any issues found.

# Database Migration

Create and apply database migrations.

## Arguments
- $ARGUMENTS: Migration name or action (e.g., "add_user_preferences", "status", "reset")

## Steps

1. If argument is "status", show migration status:
   ```bash
   pnpm --filter @saas/database prisma migrate status
   ```

2. If argument is "reset", reset database (WARNING: destructive):
   ```bash
   pnpm --filter @saas/database prisma migrate reset
   ```

3. Otherwise, create a new migration:
   ```bash
   pnpm --filter @saas/database prisma migrate dev --name $ARGUMENTS
   ```

4. Generate Prisma client:
   ```bash
   pnpm --filter @saas/database prisma generate
   ```

5. Report migration status and any schema changes.

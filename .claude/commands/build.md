# Build Project

Build all packages and apps in the correct order.

## Steps

1. Build shared packages first:
   ```bash
   pnpm --filter @saas/shared build
   pnpm --filter @saas/contracts build
   ```

2. Build database package:
   ```bash
   pnpm --filter @saas/database build
   ```

3. Build applications:
   ```bash
   pnpm --filter @saas/api build
   pnpm --filter @saas/worker build
   pnpm --filter @saas/web build
   ```

4. Verify builds completed without errors.

5. Report build status for each package.

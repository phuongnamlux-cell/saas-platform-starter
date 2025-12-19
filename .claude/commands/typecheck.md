# Type Check

Run TypeScript type checking across all packages.

## Steps

1. Build contracts first (required for type definitions):
   ```bash
   pnpm --filter @saas/contracts build
   ```

2. Type check each package:
   ```bash
   pnpm --filter @saas/api typecheck
   pnpm --filter @saas/web typecheck
   pnpm --filter @saas/worker typecheck
   ```

3. Report any type errors found.

4. For each error, suggest the fix with file path and line number.

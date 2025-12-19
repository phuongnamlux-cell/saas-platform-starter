# Run Tests

Run all tests across the monorepo.

## Steps

1. Run contract tests:
   ```bash
   pnpm --filter @saas/contracts test
   ```

2. Run API unit tests:
   ```bash
   pnpm --filter @saas/api test
   ```

3. Run worker tests:
   ```bash
   pnpm --filter @saas/worker test
   ```

4. Run web component tests:
   ```bash
   pnpm --filter @saas/web test
   ```

5. Summarize test results - report passed/failed counts for each package.

6. If any tests fail, investigate and suggest fixes.

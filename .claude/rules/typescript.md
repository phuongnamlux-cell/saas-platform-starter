# TypeScript Rules

## Code Style

- Use strict TypeScript configuration
- Prefer `interface` over `type` for object shapes
- Use explicit return types for public functions
- Avoid `any` - use `unknown` with type guards instead
- Use const assertions for literal types: `as const`

## Imports

- Use absolute imports with path aliases: `@/`, `@saas/`
- Group imports: external, internal packages, relative
- Prefer named exports over default exports

## Naming Conventions

- **Files**: kebab-case (`user-service.ts`)
- **Classes**: PascalCase (`UserService`)
- **Functions/Variables**: camelCase (`getUserById`)
- **Constants**: UPPER_SNAKE_CASE (`MAX_RETRY_COUNT`)
- **Types/Interfaces**: PascalCase (`UserResponse`)

## Error Handling

- Create custom error classes extending base Error
- Include error codes for API responses
- Log errors with context (userId, orgId, action)

## Async/Await

- Always use async/await over raw promises
- Handle errors with try/catch
- Use Promise.all for parallel operations

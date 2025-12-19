# Testing Rules

## Test Structure

- Use describe blocks for grouping related tests
- Test file naming: `*.spec.ts` for unit, `*.e2e-spec.ts` for E2E
- One assertion focus per test
- Use meaningful test descriptions: "should [action] when [condition]"

## Mocking

- Mock external dependencies (database, HTTP, file system)
- Use Jest's `jest.mock()` for module mocking
- Create mock factories for complex objects
- Reset mocks between tests with `beforeEach`

## Test Data

- Use factory functions for test data
- Don't hardcode IDs - generate with `randomUUID()`
- Keep test data minimal but realistic

## Coverage

- Aim for >80% coverage on business logic
- 100% coverage on critical paths (auth, billing)
- Don't test implementation details

## E2E Tests

- Test complete user flows
- Use test database with transactions
- Clean up test data after each test
- Test both success and error scenarios

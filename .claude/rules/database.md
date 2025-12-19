# Database Rules

## Schema Design

- Use UUID for primary keys
- Include `createdAt` and `updatedAt` on all tables
- Use soft deletes (`deletedAt`) for important entities
- Define foreign key constraints
- Add indexes for frequently queried columns

## Prisma

- Keep schema in `packages/database/prisma/schema.prisma`
- Use meaningful relation names
- Generate migrations with descriptive names
- Never edit migrations after they're applied

## Queries

- Use Prisma's type-safe queries
- Select only needed fields with `select`
- Use `include` sparingly - prefer explicit joins
- Paginate large result sets
- Use transactions for multi-table operations

## Multi-tenancy

- Always filter by `orgId` for tenant data
- Never expose data across tenants
- Validate tenant access in service layer

## Performance

- Add indexes for foreign keys
- Use connection pooling (PgBouncer in production)
- Monitor slow queries
- Use read replicas for heavy read loads

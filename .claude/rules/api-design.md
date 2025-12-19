# API Design Rules

## RESTful Conventions

- Use plural nouns for resources: `/users`, `/orgs`
- Use HTTP verbs correctly: GET (read), POST (create), PATCH (update), DELETE (remove)
- Nest related resources: `/orgs/:orgId/members`
- Use query params for filtering/pagination: `?page=1&limit=20`

## Request/Response

- All request bodies validated with Zod schemas from `@saas/contracts`
- Consistent response envelope: `{ data, meta?, error? }`
- Use appropriate HTTP status codes:
  - 200: Success
  - 201: Created
  - 400: Bad Request (validation)
  - 401: Unauthorized
  - 403: Forbidden
  - 404: Not Found
  - 500: Internal Error

## Error Responses

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human readable message",
    "details": {}
  }
}
```

## Versioning

- API versioned in URL: `/api/v1/`
- Breaking changes require new version
- Deprecate old versions with notice period

## Security

- Validate all inputs
- Sanitize outputs
- Rate limit sensitive endpoints
- Audit log important actions

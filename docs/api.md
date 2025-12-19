# API Documentation

## Base URL

- Development: `http://localhost:4000/api/v1`
- Production: `https://api.your-domain.com/api/v1`

## Interactive Docs

Swagger UI available at `/docs` (development only).

## Authentication

### Bearer Token

Include access token in Authorization header:
```
Authorization: Bearer <access_token>
```

### Cookies

Refresh token is sent as httpOnly cookie automatically.

## Endpoints

### Auth

#### Register
```http
POST /auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securepassword123",
  "name": "John Doe"
}
```

Response: `201 Created`
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com"
  },
  "message": "Please verify your email"
}
```

#### Login
```http
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securepassword123"
}
```

Response: `200 OK`
```json
{
  "accessToken": "eyJ...",
  "expiresIn": 900,
  "tokenType": "Bearer"
}
```
+ Sets `refresh_token` cookie

#### Refresh Token
```http
POST /auth/refresh
```
Uses refresh_token cookie automatically.

Response: `200 OK`
```json
{
  "accessToken": "eyJ...",
  "expiresIn": 900,
  "tokenType": "Bearer"
}
```

#### Logout
```http
POST /auth/logout
Authorization: Bearer <token>
```

Response: `204 No Content`

#### Get Profile
```http
GET /auth/me
Authorization: Bearer <token>
```

Response: `200 OK`
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "name": "John Doe",
  "emailVerifiedAt": "2024-01-01T00:00:00Z",
  "status": "active"
}
```

### Organizations

#### Create Organization
```http
POST /orgs
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "My Company",
  "slug": "my-company"
}
```

Response: `201 Created`
```json
{
  "id": "uuid",
  "name": "My Company",
  "slug": "my-company",
  "role": "owner",
  "permissions": ["org:read", "org:write", ...]
}
```

#### List My Organizations
```http
GET /orgs/me
Authorization: Bearer <token>
```

Response: `200 OK`
```json
[
  {
    "id": "uuid",
    "name": "My Company",
    "slug": "my-company",
    "role": "owner",
    "permissions": [...]
  }
]
```

#### Get Organization
```http
GET /orgs/:orgId
Authorization: Bearer <token>
```

#### Update Organization
```http
PATCH /orgs/:orgId
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "New Name"
}
```

#### Delete Organization
```http
DELETE /orgs/:orgId
Authorization: Bearer <token>
```

### Members

#### List Members
```http
GET /orgs/:orgId/members
Authorization: Bearer <token>
```

Response: `200 OK`
```json
[
  {
    "id": "membership-uuid",
    "userId": "user-uuid",
    "email": "user@example.com",
    "name": "John Doe",
    "role": "owner",
    "status": "active",
    "joinedAt": "2024-01-01T00:00:00Z"
  }
]
```

#### Remove Member
```http
DELETE /orgs/:orgId/members/:userId
Authorization: Bearer <token>
```

### Invites

#### Create Invite
```http
POST /orgs/:orgId/invites
Authorization: Bearer <token>
Content-Type: application/json

{
  "email": "newuser@example.com",
  "role": "member"
}
```

#### Accept Invite
```http
POST /invites/:token/accept
Authorization: Bearer <token>
```

### Billing

#### Create Checkout Session
```http
POST /orgs/:orgId/billing/checkout
Authorization: Bearer <token>
Content-Type: application/json

{
  "plan": "pro",
  "interval": "month"
}
```

Response: `200 OK`
```json
{
  "url": "https://checkout.stripe.com/...",
  "sessionId": "cs_xxx"
}
```

#### Create Portal Session
```http
POST /orgs/:orgId/billing/portal
Authorization: Bearer <token>
```

Response: `200 OK`
```json
{
  "url": "https://billing.stripe.com/..."
}
```

#### Get Subscription
```http
GET /orgs/:orgId/billing/subscription
Authorization: Bearer <token>
```

Response: `200 OK`
```json
{
  "id": "uuid",
  "plan": "pro",
  "status": "active",
  "currentPeriodEnd": "2024-02-01T00:00:00Z",
  "cancelAtPeriodEnd": false
}
```

#### Get Usage
```http
GET /orgs/:orgId/billing/usage
Authorization: Bearer <token>
```

Response: `200 OK`
```json
[
  {
    "metric": "members",
    "current": 3,
    "limit": 20,
    "percentage": 15
  },
  {
    "metric": "storage",
    "current": 0,
    "limit": 10,
    "percentage": 0
  }
]
```

### Audit

#### Query Audit Logs
```http
GET /orgs/:orgId/audit?action=user.login&from=2024-01-01&to=2024-01-31&limit=20
Authorization: Bearer <token>
```

Response: `200 OK`
```json
{
  "items": [
    {
      "id": "uuid",
      "action": "user.login",
      "actorUserId": "uuid",
      "actorEmail": "user@example.com",
      "metadata": {},
      "ip": "192.168.1.1",
      "createdAt": "2024-01-15T10:30:00Z"
    }
  ],
  "total": 42,
  "limit": 20,
  "offset": 0
}
```

## Error Responses

### Validation Error (400)
```json
{
  "statusCode": 400,
  "message": ["email must be an email"],
  "error": "Bad Request"
}
```

### Unauthorized (401)
```json
{
  "statusCode": 401,
  "message": "Unauthorized"
}
```

### Forbidden (403)
```json
{
  "statusCode": 403,
  "message": "Insufficient permissions"
}
```

### Not Found (404)
```json
{
  "statusCode": 404,
  "message": "Resource not found"
}
```

### Rate Limited (429)
```json
{
  "statusCode": 429,
  "message": "Too Many Requests"
}
```

## Health Endpoints

### Liveness
```http
GET /health
```

Response: `200 OK`
```json
{
  "status": "ok"
}
```

### Readiness
```http
GET /ready
```

Response: `200 OK`
```json
{
  "status": "ok",
  "checks": {
    "database": "ok",
    "redis": "ok"
  }
}
```

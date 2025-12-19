# Cloud Deployment Guide (Vercel + Fly.io)

## Architecture

```
┌─────────────────┐
│   Vercel        │ ─── Web (Next.js)
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   Fly.io        │ ─── API + Worker
└────────┬────────┘
         │
    ┌────┴────┐
    ▼         ▼
┌───────┐ ┌───────┐
│ Neon  │ │Upstash│
│  DB   │ │ Redis │
└───────┘ └───────┘
```

## Prerequisites

- Vercel account
- Fly.io account
- Neon (PostgreSQL) or Supabase account
- Upstash (Redis) or Redis Cloud account

## Step 1: Setup Managed Services

### PostgreSQL (Neon)

1. Create project at neon.tech
2. Copy connection string
3. Save as `DATABASE_URL`

### Redis (Upstash)

1. Create database at upstash.com
2. Copy Redis URL
3. Save as `REDIS_URL`

## Step 2: Deploy Web to Vercel

### Connect Repository

1. Import project in Vercel dashboard
2. Set root directory: `apps/web`
3. Framework preset: Next.js

### Configure Environment Variables

```env
NEXT_PUBLIC_API_URL=https://api.your-app.fly.dev
```

### Deploy

Vercel automatically deploys on push to main.

## Step 3: Deploy API to Fly.io

### Install Fly CLI

```bash
curl -L https://fly.io/install.sh | sh
fly auth login
```

### Create App

```bash
cd apps/api
fly launch --no-deploy
```

### Configure fly.toml

```toml
app = "your-api-app"
primary_region = "iad"

[build]
  dockerfile = "../../infra/docker/Dockerfile.api"

[http_service]
  internal_port = 4000
  force_https = true
  auto_stop_machines = true
  auto_start_machines = true

[[services.http_checks]]
  interval = "10s"
  timeout = "2s"
  path = "/health"
```

### Set Secrets

```bash
fly secrets set \
  DATABASE_URL="postgresql://..." \
  REDIS_URL="redis://..." \
  JWT_ACCESS_SECRET="..." \
  JWT_REFRESH_SECRET="..." \
  STRIPE_SECRET_KEY="..." \
  STRIPE_WEBHOOK_SECRET="..." \
  WEB_URL="https://your-app.vercel.app"
```

### Deploy

```bash
fly deploy
```

## Step 4: Deploy Worker to Fly.io

### Create Worker App

```bash
cd apps/worker
fly launch --no-deploy
```

### Configure fly.toml

```toml
app = "your-worker-app"
primary_region = "iad"

[build]
  dockerfile = "../../infra/docker/Dockerfile.worker"

# No HTTP service for worker
```

### Set Secrets (same as API)

```bash
fly secrets set \
  DATABASE_URL="postgresql://..." \
  REDIS_URL="..." \
  # ... other secrets
```

### Deploy

```bash
fly deploy
```

## Step 5: Run Migrations

```bash
fly ssh console -a your-api-app
pnpm db:migrate
```

## Custom Domain Setup

### Vercel (Web)

1. Go to Project Settings > Domains
2. Add your domain
3. Update DNS records

### Fly.io (API)

```bash
fly certs create api.your-domain.com -a your-api-app
```

Update DNS to point to Fly.io.

## Environment Variables Summary

### Vercel (Web)

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_API_URL` | API server URL |

### Fly.io (API & Worker)

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis connection string |
| `JWT_ACCESS_SECRET` | JWT signing secret |
| `JWT_REFRESH_SECRET` | Refresh token secret |
| `WEB_URL` | Frontend URL (for CORS) |
| `STRIPE_SECRET_KEY` | Stripe API key |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook secret |
| `ADMIN_USER` | Bull Board admin user |
| `ADMIN_PASSWORD` | Bull Board admin password |

## Scaling

### Vercel
- Auto-scales based on traffic
- Edge functions for static content

### Fly.io

```bash
# Scale API
fly scale count 2 -a your-api-app

# Scale Worker
fly scale count 2 -a your-worker-app
```

## Monitoring

### Fly.io Dashboard
- Metrics, logs, and alerts built-in

### Vercel Analytics
- Web Vitals and function metrics

## Cost Optimization

- Fly.io: Use `auto_stop_machines = true` for dev environments
- Vercel: Use Hobby plan for side projects
- Neon: Free tier includes 3GB storage
- Upstash: Free tier includes 10K commands/day

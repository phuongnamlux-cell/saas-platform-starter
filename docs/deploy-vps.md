# VPS/Docker Deployment Guide

## Prerequisites

- VPS with 2GB+ RAM, 2 vCPU
- Docker & Docker Compose installed
- Domain with DNS pointing to VPS
- SSL certificate (Caddy handles automatically)

## Deployment Steps

### 1. Clone Repository

```bash
git clone <repo-url> /opt/saas
cd /opt/saas
```

### 2. Configure Environment

```bash
cp .env.prod.example .env.prod

# Edit with production values
nano .env.prod
```

Required production variables:
```env
NODE_ENV=production
DATABASE_URL=postgresql://user:pass@postgres:5432/saas
REDIS_HOST=redis
REDIS_PORT=6379

JWT_ACCESS_SECRET=<generate-strong-secret>
JWT_REFRESH_SECRET=<generate-strong-secret>

WEB_URL=https://your-domain.com
API_URL=https://api.your-domain.com

STRIPE_SECRET_KEY=sk_live_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx

SMTP_HOST=smtp.provider.com
SMTP_PORT=587
SMTP_USER=xxx
SMTP_PASS=xxx

ADMIN_USER=admin
ADMIN_PASSWORD=<strong-password>
```

### 3. Build Images

```bash
# Build all images
docker compose -f infra/docker/docker-compose.prod.yml build
```

### 4. Initialize Database

```bash
# Start database first
docker compose -f infra/docker/docker-compose.prod.yml up -d postgres

# Run migrations
docker compose -f infra/docker/docker-compose.prod.yml run --rm api pnpm db:migrate
```

### 5. Deploy All Services

```bash
docker compose -f infra/docker/docker-compose.prod.yml up -d
```

### 6. Configure Reverse Proxy

Edit `infra/docker/Caddyfile`:
```
your-domain.com {
    reverse_proxy web:3000
}

api.your-domain.com {
    reverse_proxy api:4000
}
```

### 7. SSL Setup

Caddy automatically provisions SSL certificates via Let's Encrypt.

## Service Management

### View Logs
```bash
# All services
docker compose -f infra/docker/docker-compose.prod.yml logs -f

# Specific service
docker compose -f infra/docker/docker-compose.prod.yml logs -f api
```

### Restart Services
```bash
docker compose -f infra/docker/docker-compose.prod.yml restart api worker
```

### Update Deployment
```bash
git pull
docker compose -f infra/docker/docker-compose.prod.yml build
docker compose -f infra/docker/docker-compose.prod.yml up -d
```

## Database Backup

### Manual Backup
```bash
./infra/scripts/backup-postgres.sh
```

### Automated Backups
Add to crontab:
```bash
0 2 * * * /opt/saas/infra/scripts/backup-postgres.sh
```

### Restore from Backup
```bash
docker compose -f infra/docker/docker-compose.prod.yml exec -T postgres \
  psql -U postgres saas < backup.sql
```

## Monitoring

### Health Checks
- API: `https://api.your-domain.com/health`
- API Readiness: `https://api.your-domain.com/ready`

### Bull Board (Queue Admin)
- URL: `https://api.your-domain.com/admin/queues`
- Protected by basic auth (ADMIN_USER/ADMIN_PASSWORD)

## Security Checklist

- [ ] Change default passwords
- [ ] Set strong JWT secrets (32+ chars)
- [ ] Enable firewall (ufw)
- [ ] Only expose ports 80, 443
- [ ] Enable automatic security updates
- [ ] Setup backup rotation
- [ ] Configure log rotation

## Troubleshooting

### Container Won't Start
```bash
docker compose -f infra/docker/docker-compose.prod.yml logs <service>
```

### Database Connection Issues
```bash
# Test connection
docker compose -f infra/docker/docker-compose.prod.yml exec postgres pg_isready
```

### Out of Memory
```bash
# Check memory usage
docker stats
# Increase swap if needed
```

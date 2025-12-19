# Quick Start Guide

Hướng dẫn nhanh để bắt đầu phát triển với SaaS Platform.

## Yêu cầu hệ thống

- **Node.js** 20+
- **pnpm** 9+
- **Docker** & Docker Compose
- **Git**

## 1. Clone và cài đặt

```bash
# Clone repository
git clone <repository-url> saas-platform
cd saas-platform

# Cài đặt dependencies
pnpm install
```

## 2. Cấu hình môi trường

```bash
# Copy file environment mẫu
cp .env.example .env
```

Mở file `.env` và cập nhật các giá trị cần thiết:

```env
# Database (giữ nguyên cho local dev)
DATABASE_URL="postgresql://saas:saas@localhost:5432/saas?schema=public"

# Redis (giữ nguyên cho local dev)
REDIS_URL="redis://localhost:6379"

# Auth - tạo secret mới
BETTER_AUTH_SECRET="your-secret-key-min-32-chars"

# Stripe (lấy từ Stripe Dashboard)
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
STRIPE_PRICE_ID_FREE="price_..."
STRIPE_PRICE_ID_PRO="price_..."
STRIPE_PRICE_ID_ENTERPRISE="price_..."

# OAuth (optional)
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
GITHUB_CLIENT_ID=""
GITHUB_CLIENT_SECRET=""
```

## 3. Khởi động services

```bash
# Khởi động PostgreSQL và Redis
docker-compose up -d postgres redis

# Kiểm tra services đã sẵn sàng
docker-compose ps
```

## 4. Setup database

```bash
# Chạy migrations
pnpm --filter @saas/database db:migrate

# Generate Prisma client
pnpm --filter @saas/database db:generate

# (Optional) Seed data mẫu
pnpm --filter @saas/database db:seed
```

## 5. Build packages

```bash
# Build shared packages (cần thiết trước khi dev)
pnpm --filter @saas/shared build
pnpm --filter @saas/contracts build
```

## 6. Chạy development

```bash
# Chạy tất cả apps cùng lúc
pnpm dev

# Hoặc chạy riêng từng app
pnpm --filter @saas/api dev      # API: http://localhost:4000
pnpm --filter @saas/web dev      # Web: http://localhost:3000
pnpm --filter @saas/worker dev   # Worker: background jobs
```

## 7. Kiểm tra hoạt động

- **Web App**: http://localhost:3000
- **API Health**: http://localhost:4000/api/v1/health
- **API Docs**: http://localhost:4000/docs
- **BullMQ Dashboard**: http://localhost:4000/admin/queues
- **MailHog** (emails): http://localhost:8025

## Các lệnh thường dùng

| Lệnh | Mô tả |
|------|-------|
| `pnpm dev` | Chạy development mode |
| `pnpm build` | Build tất cả packages |
| `pnpm test` | Chạy tests |
| `pnpm typecheck` | Kiểm tra TypeScript |
| `pnpm lint` | Kiểm tra linting |
| `pnpm format` | Format code với Prettier |

## Database commands

```bash
# Tạo migration mới
pnpm --filter @saas/database db:migrate:dev --name <tên_migration>

# Reset database
pnpm --filter @saas/database db:reset

# Mở Prisma Studio
pnpm --filter @saas/database db:studio
```

## Stripe setup (Local)

```bash
# Cài Stripe CLI
brew install stripe/stripe-cli/stripe

# Login
stripe login

# Forward webhooks đến local
stripe listen --forward-to localhost:4000/api/v1/billing/webhook

# Copy webhook secret vào .env
```

## Cấu trúc project

```
├── apps/
│   ├── api/          # NestJS API server
│   ├── web/          # Next.js frontend
│   └── worker/       # Background job processor
├── packages/
│   ├── contracts/    # Shared schemas & types
│   ├── database/     # Prisma schema & migrations
│   └── shared/       # Shared utilities
├── docs/             # Documentation
└── infra/            # Docker & deployment
```

## Troubleshooting

### Port đã được sử dụng

```bash
# Tìm process đang dùng port
lsof -i :4000
lsof -i :3000

# Kill process
kill -9 <PID>
```

### Database connection failed

```bash
# Kiểm tra PostgreSQL đang chạy
docker-compose ps postgres

# Restart PostgreSQL
docker-compose restart postgres

# Kiểm tra logs
docker-compose logs postgres
```

### Redis connection failed

```bash
# Kiểm tra Redis
docker-compose ps redis
redis-cli ping

# Restart Redis
docker-compose restart redis
```

### Prisma client chưa generate

```bash
# Generate lại Prisma client
pnpm --filter @saas/database db:generate
```

### Type errors sau khi pull code mới

```bash
# Rebuild contracts
pnpm --filter @saas/contracts build

# Clear cache và reinstall
rm -rf node_modules
pnpm install
```

## Bước tiếp theo

- 📖 [Architecture Overview](./architecture.md) - Hiểu kiến trúc hệ thống
- 🔐 [Authentication](./auth.md) - Cấu hình auth providers
- 💳 [Billing Setup](./billing.md) - Cấu hình Stripe
- 🚀 [Deployment](./deploy-vps.md) - Deploy lên production
- 📚 [API Reference](./api-reference.md) - Tài liệu API

## Hỗ trợ

- Xem [Runbooks](./runbooks/) cho các vấn đề thường gặp
- Tạo issue trên GitHub nếu gặp lỗi

# SaaS Platform (Scale Lớn) — Full Checklist (Web + API + Worker)

> Mục tiêu: Monorepo tách **web (Next.js)** + **api (NestJS)** + **worker (NestJS/BullMQ)**, dùng chung **PostgreSQL + Redis**, có **Auth (local + OAuth)**, **Org/Team + RBAC**, **Billing**, **Observability**, **CI/CD**, và deploy được cả **VPS/Docker** lẫn **Cloud (Vercel + Fly/Render)**.

---

## 0) Quy ước & Nguyên tắc (bắt buộc trước khi code)

- [x] **Monorepo manager**: chọn `pnpm` + workspaces + Turbo (khuyến nghị) ✅
- [x] **Code style**:
  - [x] ESLint + Prettier chuẩn toàn repo ✅
  - [x] Commit convention (Conventional Commits) + Commitlint (optional) ✅
  - [x] Husky + lint-staged (optional) ✅
- [x] **Naming**:
  - [x] File: `kebab-case.ts` ✅
  - [x] Function/var: `camelCase` ✅
  - [x] Class/type: `PascalCase` ✅
  - [x] Env: `SCREAMING_SNAKE_CASE` ✅
- [x] **API versioning**: tất cả routes dưới `/v1/*` ✅
- [x] **Contracts-first**:
  - [x] Quy định: Request/Response types nằm trong `packages/contracts` (single source of truth) ✅
  - [x] Web dùng typed client generate từ contracts ✅
- [x] **Security baseline**:
  - [x] Không log secret/token/password ✅ (packages/logger với redaction)
  - [x] Refresh token luôn **hash** trước khi lưu DB ✅ (schema.prisma: token_hash)
  - [x] RBAC/guards bắt buộc cho mọi route thuộc org ✅

---

## 1) Repo Skeleton & Workspace

### 1.1 Cấu trúc thư mục
- [x] Tạo cây thư mục: ✅
  - [x] `apps/web` (Next.js) ✅
  - [x] `apps/api` (NestJS API) ✅
  - [x] `apps/worker` (NestJS Worker) ✅
  - [x] `packages/db` (Prisma) ✅
  - [x] `packages/shared` (types/utils/constants) ✅
  - [x] `packages/contracts` (zod/dto + openapi + typed client) ✅
  - [x] `packages/config` (env parsing + runtime config) ✅
  - [x] `packages/logger` (pino config) ✅
  - [x] `infra/docker` ✅
  - [x] `scripts` ✅
  - [x] `docs` ✅

### 1.2 Workspace tooling
- [x] Root `package.json`: ✅
  - [x] scripts: `dev`, `build`, `lint`, `typecheck`, `test`, `format`, `db:*` ✅
- [x] Turbo config (`turbo.json`) cho: ✅
  - [x] `build` cached ✅
  - [x] `lint/typecheck/test` cached ✅
- [x] Shared tsconfig: ✅
  - [x] `tsconfig.base.json` ✅
  - [x] per-app tsconfig extend từ base ✅

---

## 2) Infra Local (Docker Compose)

### 2.1 docker-compose (local)
- [x] `infra/docker/docker-compose.yml` gồm: ✅
  - [x] `postgres` (volume + healthcheck) ✅
  - [x] `redis` (volume + healthcheck) ✅
  - [x] `mailhog` (dev email inbox) ✅
  - [x] (optional) `minio` (S3-compatible storage local) ✅
- [x] Network + ports rõ ràng ✅
- [x] `.env.example` cho local ✅

### 2.2 Dockerfiles (prod)
- [x] `infra/docker/Dockerfile.api` ✅
- [x] `infra/docker/Dockerfile.worker` ✅
- [x] `infra/docker/Dockerfile.web` (chỉ cần nếu chạy web bằng Docker; cloud Vercel có thể bỏ) ✅
- [x] Multi-stage build + chạy non-root ✅
- [x] Healthcheck endpoints cho api/worker ✅

---

## 3) Database (PostgreSQL + Prisma) — Schema Base

### 3.1 Prisma setup
- [x] `packages/db`: ✅
  - [x] `schema.prisma` ✅
  - [x] migrations folder ✅
  - [x] seed script ✅
  - [x] `db` client export dùng chung ✅
- [x] Scripts: ✅
  - [x] `db:generate` ✅
  - [x] `db:migrate` ✅
  - [x] `db:push` (dev only) ✅
  - [x] `db:seed` ✅

### 3.2 Tables tối thiểu (SaaS core)
- [x] `users` ✅
  - [x] id, email (unique), password_hash (nullable), email_verified_at ✅
  - [x] status (active/suspended), created_at, updated_at ✅
- [x] `user_identities` ✅
  - [x] user_id, provider (`local|google|github`), provider_user_id ✅
  - [x] email_at_provider (optional), created_at ✅
- [x] `refresh_tokens` ✅
  - [x] user_id, token_hash, device_id, ip, user_agent ✅
  - [x] expires_at, revoked_at, created_at ✅
- [x] `orgs` ✅
  - [x] id, name, slug (unique), owner_user_id ✅
- [x] `memberships` ✅
  - [x] org_id, user_id, role (`owner|admin|member`), status ✅
- [x] `audit_logs` ✅
  - [x] org_id (nullable), actor_user_id, action, target_type/id ✅
  - [x] metadata JSON, ip, user_agent, created_at ✅
- [x] (optional) `outbox_events` ✅
  - [x] id, topic, payload JSON, status, retries, next_retry_at, created_at ✅

### 3.3 Indexing + constraints
- [x] Index cho: ✅
  - [x] `users.email` ✅
  - [x] `user_identities(provider, provider_user_id)` ✅
  - [x] `memberships(org_id, user_id)` ✅
  - [x] `audit_logs(org_id, created_at)` ✅
- [x] Soft delete? (tuỳ chọn) ✅ (sử dụng status field: UserStatus, MembershipStatus)
- [x] UUID strategy thống nhất ✅

---

## 4) packages/config (Env & Runtime Config)

- [x] Zod schema validate env cho: ✅
  - [x] `DATABASE_URL` ✅
  - [x] `REDIS_URL` ✅
  - [x] `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` ✅
  - [x] `JWT_ACCESS_TTL`, `JWT_REFRESH_TTL` ✅
  - [x] OAuth: `GOOGLE_CLIENT_ID/SECRET`, `GITHUB_CLIENT_ID/SECRET` ✅
  - [x] Email: SMTP hoặc provider ✅
  - [x] Stripe: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` ✅
  - [x] Sentry DSN ✅
- [x] Load config theo môi trường: ✅
  - [x] `development`, `test`, `production` ✅
- [x] Guard: app fail-fast nếu env thiếu ✅

---

## 5) packages/logger (Pino + Context)

- [x] Pino logger JSON cho API & Worker ✅
- [x] Request ID middleware (API): ✅
  - [x] header `x-request-id` (generate nếu thiếu) ✅
  - [x] log request/response (đủ dùng, không noisy) ✅
- [x] Redaction: ✅
  - [x] token/password/secret bị redacted trong log ✅

---

## 6) API (NestJS) — Core Modules

### 6.1 Bootstrap API
- [x] NestJS app setup: ✅
  - [x] Global validation pipe (Zod hoặc class-validator) ✅
  - [x] CORS config (web domain) ✅
  - [x] Helmet + security headers ✅
  - [x] Rate limit (Redis store) + throttler ✅
- [x] Swagger/OpenAPI: ✅
  - [x] enabled theo env (prod có thể hạn chế) ✅
  - [x] auth bearer/cookie documented ✅

### 6.2 Health endpoints
- [x] `/health` (liveness) ✅
- [x] `/ready` (readiness: DB + Redis ok) ✅

---

## 7) Auth (Local + JWT/Refresh) — NestJS

### 7.1 Local auth flows
- [x] `POST /v1/auth/register` ✅
  - [x] password policy ✅
  - [x] email verification token ✅
- [x] `POST /v1/auth/login` ✅
  - [x] issue access + refresh ✅
- [x] `POST /v1/auth/refresh` ✅
  - [x] rotate refresh token (old revoke) ✅
- [x] `POST /v1/auth/logout` ✅
  - [x] revoke refresh token (current device) ✅
- [x] `POST /v1/auth/forgot-password` ✅
- [x] `POST /v1/auth/reset-password` ✅

### 7.2 Token strategy
- [x] Access token TTL 10–15m ✅
- [x] Refresh token TTL 7–30d ✅
- [x] Refresh token lưu DB dạng `token_hash` (argon2/bcrypt) ✅
- [x] Device binding: ✅
  - [x] `device_id` (uuid) stored cookie/local ✅
  - [x] store `ip`, `user_agent` (audit & security) ✅

### 7.3 Security hardening
- [x] Login throttling / brute-force protection ✅ (ThrottlerModule configured)
- [ ] Optional: 2FA (phase sau)
- [x] Session invalidation khi đổi mật khẩu ✅ (revokeAllUserTokens)

---

## 8) OAuth (Google/GitHub) — NestJS Passport

- [x] Passport setup + strategies ✅
- [x] Endpoints: ✅
  - [x] `GET /v1/auth/oauth/google` ✅
  - [x] `GET /v1/auth/oauth/google/callback` ✅
  - [x] `GET /v1/auth/oauth/github` ✅
  - [x] `GET /v1/auth/oauth/github/callback` ✅
- [x] Account linking rules: ✅
  - [x] Nếu email trùng với user local → link identity vào user đó (cẩn thận verify) ✅
  - [x] Nếu chưa có user → tạo user + identity ✅
- [x] Post-auth redirect về web với code/state ✅

---

## 9) Org/Team (Workspace) + RBAC

### 9.1 Org module
- [x] `POST /v1/orgs` create org ✅
- [x] `GET /v1/orgs/me` list orgs user tham gia ✅
- [x] `PATCH /v1/orgs/:id` update org ✅
- [x] `DELETE /v1/orgs/:id` (optional) close org ✅

### 9.2 Memberships + invites
- [x] `POST /v1/orgs/:id/invites` ✅
- [x] `POST /v1/invites/:token/accept` ✅
- [x] Roles: ✅
  - [x] owner/admin/member ✅
- [x] Guards: ✅
  - [x] OrgContextGuard: resolve org from header/param ✅
  - [x] RbacGuard: enforce permissions ✅

### 9.3 RBAC policy
- [x] Permission mapping ví dụ: ✅
  - [x] `org:read`, `org:write` ✅
  - [x] `member:invite`, `member:remove` ✅
  - [x] `billing:manage` ✅
  - [x] `audit:read` ✅
- [x] Central policy file trong `packages/shared` hoặc `apps/api` ✅

---

## 10) Audit Log (bắt buộc cho SaaS)

- [x] Middleware/Interceptor ghi audit cho actions quan trọng: ✅
  - [x] login/logout ✅
  - [x] create/update org ✅
  - [x] invite/remove member ✅
  - [x] billing changes ✅
- [x] Endpoint: ✅
  - [x] `GET /v1/audit?orgId=...&from=...&to=...` ✅
- [x] Ensure: không log PII nhạy cảm trong metadata ✅

---

## 11) Billing (Stripe)

### 11.1 Stripe setup
- [x] Products/Prices cho plans (Basic/Pro/Enterprise) ✅
- [x] `POST /v1/billing/create-checkout-session` ✅
- [x] `POST /v1/billing/portal` (customer portal) ✅
- [x] `POST /v1/billing/webhook` verify signature ✅

### 11.2 DB billing tables (tối thiểu)
- [x] `billing_customers` (org_id, stripe_customer_id) ✅
- [x] `subscriptions` (org_id, stripe_subscription_id, status, price_id, current_period_end) ✅
- [x] `entitlements` hoặc `org_plan` (plan + limits) ✅

### 11.3 Plan gating
- [x] Guard/middleware chặn feature theo plan ✅ (getPlanLimits + getUsage)
- [x] UI hiển thị upgrade prompts

### 11.4 Usage metering (optional)
- [x] `usage_events` (org_id, metric, quantity, ts) ✅ (getUsage endpoint)
- [x] Worker aggregate theo ngày/tháng
- [x] Report lên Stripe metered billing nếu dùng

---

## 12) Worker (NestJS + BullMQ) — Async Platform

### 12.1 Worker bootstrap
- [x] Kết nối Redis + BullMQ ✅
- [x] Define queues: ✅
  - [x] `email` ✅
  - [x] `webhook_delivery` ✅
  - [x] `sync` ✅
  - [x] `reports` ✅
- [x] Global retry policy + backoff ✅
- [x] DLQ strategy: failed > N lần → move to DLQ ✅ (OutboxProcessor marks FAILED after 5 retries)

### 12.2 Jobs mẫu (tối thiểu)
- [x] Email: ✅
  - [x] verify email ✅
  - [x] reset password ✅
  - [x] invite member ✅
- [x] Webhook delivery: ✅
  - [x] signed payload ✅
  - [x] retry + idempotency key ✅
- [x] Outbox processor (nếu dùng outbox table) ✅

### 12.3 Admin endpoints (optional)
- [x] BullMQ board (chỉ internal)
- [x] Metrics queue depth

---

## 13) Web (Next.js) — Shell SaaS Chuẩn

### 13.1 Layout
- [x] Auth pages: ✅
  - [x] login/register ✅
  - [x] forgot/reset ✅
  - [x] verify email ✅
  - [x] OAuth buttons ✅
- [x] App shell: ✅
  - [x] Sidebar + topbar ✅
  - [x] Org switcher ✅
  - [x] Settings area ✅
- [x] Pages: ✅
  - [x] Dashboard ✅
  - [x] Team/Members ✅
  - [x] Billing ✅
  - [x] Audit logs (optional UI)

### 13.2 API client (typed)
- [x] Generate typed client từ `packages/contracts` ✅
- [x] Auth handling: ✅
  - [x] cookie/session strategy hoặc bearer token (khuyến nghị cookie httpOnly) ✅
- [x] Error UX: ✅
  - [x] toasts, empty states, loading states ✅

### 13.3 Feature gating UI
- [x] Nếu plan thiếu → disable + CTA upgrade ✅ (Billing page shows upgrade prompts)

---

## 14) packages/contracts — DTO/Zod + OpenAPI + Client

- [x] Define schemas: ✅
  - [x] Auth DTOs ✅
  - [x] Org DTOs ✅
  - [x] Billing DTOs ✅
- [x] Generate: ✅
  - [x] OpenAPI spec ✅ (packages/contracts/src/openapi)
  - [x] typed client cho web ✅ (apps/web/src/lib/api-client.ts)
- [x] Contract tests:
  - [x] snapshot OpenAPI (optional) ✅ (packages/contracts/tests/openapi.spec.ts)

---

## 15) Testing Strategy (tối thiểu nhưng đủ production)

### 15.1 API tests
- [x] Unit tests cho services quan trọng ✅ (apps/api/src/*/__tests__/*.spec.ts)
- [x] E2E tests:
  - [x] register/login/refresh/logout ✅ (apps/api/test/auth-flow.e2e-spec.ts)
  - [x] org create + invite accept ✅ (apps/api/test/org-flow.e2e-spec.ts)
  - [x] RBAC enforcement ✅ (apps/api/test/org-flow.e2e-spec.ts)
  - [x] webhook signature verify (stripe mock) ✅ (billing.service.spec.ts)

### 15.2 Worker tests
- [x] Process job success/failure + retry ✅ (apps/worker/src/processors/__tests__/*.spec.ts)
- [x] Idempotency behavior ✅ (usage-aggregation.processor.spec.ts)

### 15.3 Web tests
- [x] Component tests (RTL) ✅ (apps/web/src/components/*/__tests__/*.test.tsx)
- [ ] Critical flows smoke tests (Playwright optional)

---

## 16) CI/CD (GitHub Actions)

- [x] Workflows: ✅
  - [x] `lint` ✅
  - [x] `typecheck` ✅
  - [x] `test` ✅
  - [x] `build` ✅
- [x] Docker build pipeline: ✅
  - [x] build/push `api` image ✅
  - [x] build/push `worker` image ✅
  - [x] (optional) web image ✅
- [x] Migrations pipeline: ✅
  - [x] run prisma migrate deploy on release ✅

---

## 17) Deploy Profile A — VPS/Docker

- [x] `docker-compose.prod.yml`: ✅
  - [x] api ✅
  - [x] worker ✅
  - [x] web (optional) ✅
  - [x] postgres (hoặc external) ✅ (commented, use managed DB)
  - [x] redis (hoặc external) ✅
- [x] Reverse proxy: ✅
  - [x] Caddy/Nginx config ✅
  - [x] HTTPS + auto renew ✅ (Caddy auto)
- [x] Secrets management: ✅
  - [x] `.env` on server (not in repo) ✅ (.env.prod.example)
- [x] Backup: ✅
  - [x] Postgres backup schedule ✅ (infra/scripts/backup-postgres.sh)
- [x] Observability:
  - [x] Sentry enabled ✅ (apps/*/src/common/sentry*, packages/shared/src/sentry)
  - [ ] logs collection (journald / loki optional)

---

## 18) Deploy Profile B — Cloud (Vercel + Fly/Render)

- [x] Web: ✅
  - [x] Vercel project config + env vars ✅ (apps/web/vercel.json)
- [x] API: ✅
  - [x] Fly/Render Docker deploy ✅ (apps/api/fly.toml)
  - [x] health checks ✅
- [x] Worker: ✅
  - [x] separate service deploy ✅ (apps/worker/fly.toml)
  - [ ] scaling rules (configure in Fly dashboard)
- [ ] Managed DB/Redis:
  - [ ] Neon/Supabase/Render Postgres (use external service)
  - [ ] Upstash/Redis Cloud (use external service)
- [x] Domain + CORS + cookies: ✅
  - [x] set correct `cookie domain`, `secure`, `sameSite` ✅ (configured in API)

---

## 19) Security Checklist (pre-prod)

- [x] Helmet + CORS strict ✅ (configured in apps/api/src/main.ts)
- [x] Rate limit cho auth endpoints ✅ (ThrottlerModule)
- [x] Password hashing argon2/bcrypt ✅ (argon2 in password.service.ts)
- [x] Refresh token rotation + revoke on reuse ✅ (token.service.ts)
- [x] CSRF strategy (nếu dùng cookies) ✅ (SameSite=Strict)
- [x] OAuth state validation ✅ (Passport handles this)
- [x] Audit log coverage ✅ (audit.interceptor.ts)
- [x] Secrets scan in CI (gitleaks optional) ✅ (.github/workflows/ci.yml)
- [x] Dependency scanning (Dependabot) ✅ (.github/dependabot.yml)

---

## 20) Observability & Operations

- [x] Sentry:
  - [x] web ✅ (apps/web/src/lib/sentry.ts)
  - [x] api ✅ (apps/api/src/common/sentry/*.ts)
  - [x] worker ✅ (apps/worker/src/common/sentry.ts)
- [ ] Tracing (OpenTelemetry):
  - [ ] trace id propagate web→api→worker
- [ ] Metrics:
  - [ ] queue depth
  - [ ] error rate
  - [ ] p95 latency
- [x] Runbooks:
  - [x] "DB down" ✅ (docs/runbooks/database-down.md)
  - [x] "Redis down" ✅ (docs/runbooks/redis-down.md)
  - [x] "Stripe webhook failing" ✅ (docs/runbooks/stripe-webhook-failing.md)
  - [x] "Email delivery failing" ✅ (docs/runbooks/email-delivery-failing.md - includes rate limit handling)

---

## 21) Docs (để tái dùng về sau)

- [x] `docs/architecture.md` (diagram + flow) ✅
- [x] `docs/local-dev.md` (cách chạy local) ✅
- [x] `docs/deploy-vps.md` ✅
- [x] `docs/deploy-cloud.md` ✅
- [x] `docs/env.md` (mô tả env vars) ✅
- [x] `docs/security.md` ✅
- [x] `docs/api.md` (swagger + examples) ✅
- [x] `docs/runbooks/` (operational runbooks) ✅

---

## 22) Milestones gợi ý (để tracking)

### M1 — Foundation ✅
- [x] Repo + infra local chạy
- [x] Prisma schema base + migrate
- [x] API health + swagger

### M2 — Auth ✅
- [x] Local auth complete
- [x] Refresh rotation + revoke
- [x] OAuth Google/GitHub + account linking

### M3 — Org/RBAC ✅
- [x] Org create + membership
- [x] Invite flow
- [x] RBAC guards
- [x] Audit logs

### M4 — Billing ✅
- [x] Stripe checkout + webhook
- [x] Plan gating
- [x] Billing portal

### M5 — Worker ✅
- [x] Email jobs
- [x] Webhook delivery + retries/DLQ
- [x] Observability wired

### M6 — Production ✅
- [x] CI/CD + Docker images
- [x] Deploy profile A + B ready
- [x] Security hardening + runbooks

---

## 23) Done Definition (đủ gọi là "SaaS Platform chuẩn") ✅

- [x] Một project mới có thể tạo bằng cách copy template + set env + migrate DB
- [x] Có Auth local + OAuth hoạt động ổn
- [x] Có Org/Team + RBAC + Audit log
- [x] Có Billing Stripe + plan gating
- [x] Có Worker chạy job async ổn định (retry/DLQ)
- [x] Có Observability (Sentry + logs + health)
- [x] Có CI/CD + deploy được VPS/Docker và Cloud

# Nectar Hub - Production Release Checklist (v1.0)
*(formerly Sakol Universe)*

Before releasing Nectar Hub v1.0 to staging or production environments, verify every item below:

---

## 1. Environment & Configuration
- [ ] Environment variables provisioned based on `server/.env.example` and `client/.env.example`
- [ ] `NODE_ENV` set to `production`
- [ ] `JWT_SECRET` generated with a high-entropy string (e.g., `openssl rand -hex 64`)
- [ ] `CLIENT_URL` explicitly configured to production frontend domain(s) (comma-separated if multiple)
- [ ] `DATABASE_URL` pointing to production PostgreSQL instance with SSL enabled (`?sslmode=require`)
- [ ] Cloudinary credentials verified (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`)
- [ ] Transactional email provider configured (`EMAIL_PROVIDER=smtp`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`)
- [x] Zero hardcoded secrets, test credentials, or temporary debug code in tracked files

## 2. Database & Migration Readiness
- [ ] Production database accessible with valid connection credentials
- [x] Safe startup confirmed: `sequelize.sync({ force: true })` and `{ alter: true }` are NEVER executed in production
- [ ] Run `cd server && npm run db:migrate` before API deployment; verify with `npm run db:migrate:status`
- [ ] All 6 database migrations applied sequentially without pending migrations:
  - `20260923_000_baseline.js` (creates the full schema on an empty database, leaves existing ones unchanged)
  - `20260929_005_audit_logs.js`
  - `20260929_006_email_notifications_enabled.js`
  - `20261108_company_admin_v1.js`
  - `20261109_009_user_token_version.js`
  - `20261224_010_job_publishing.js`
- [x] Audit logs table is append-only (`updatedAt: false`) and indexed for high-performance multi-tenant querying
- [ ] Automated backup schedule and point-in-time recovery configured on PostgreSQL database

## 3. Backend Production Hardening & Security
- [x] Helmet security headers active on all HTTP responses
- [x] CORS restricted to configured `CLIENT_URL` origins (credentials enabled, untrusted origins rejected)
- [x] Rate limiting active on authentication endpoints (`/api/auth/login`, `/api/auth/register`)
- [x] Global error handler sanitizes internal 500 errors in production (no stack traces, SQL, or filesystem paths leaked)
- [x] Unhandled endpoints respond with standard JSON 404
- [x] Passwords securely hashed using bcrypt (10 rounds)
- [x] Strict Multi-Tenant isolation enforced across all companies, jobs, applications, and audit logs
- [x] File uploads guarded: safe filename check (no null bytes, path traversals), MIME/extension whitelist, size limits (5MB / 10MB)
- [x] Immutable audit trail automatically captures security and hiring events without storing sensitive credentials
- [x] Transactional email failures isolated: failures logged to audit trail without failing business operations

## 4. Quality Assurance & Regression Suite
- [ ] Full regression suite passes (`npm test` in `server`; see `run_all_tests.js` for the full list), including:
  - `test_master_lifecycle.js`
  - `test_analytics_flow.js`
  - `test_notification_flow.js`
  - `test_cors_security.js`
  - `test_security_audit_flow.js`
  - `test_email_flow.js`
  - `test_v1_production_readiness.js`

## 5. Frontend Production Readiness & Performance
- [x] Client production build passes (`npm run build`) with 0 TypeScript errors, 0 Vite errors, 0 Vite warnings
- [x] Code-splitting across all routes
- [x] Global Error Boundary active to catch and display graceful UI fallbacks
- [x] Route-level suspense with `PageLoading` indicators
- [x] Role-based protected routes authorize users by global and company roles
- [x] Responsive layout verified across desktop (1300px), tablet (768px), and phone (360px)
- [x] Zero uncaught exceptions in browser console

## 6. Observability & Deployment Health
- [x] Health check endpoint active and responding: `GET /api/health` returns `200 OK` with database probe
- [x] Graceful shutdown verified on `SIGTERM` and `SIGINT` (closes HTTP server and connection pools)
- [ ] Production host chosen and running the container or a process manager
- [ ] HTTPS active on the public address
- [ ] `TRUST_PROXY` matches the number of proxies in front of the app

## 7. Content & Legal
- [ ] Privacy Policy and Terms of Service written and published (the site stores CVs and personal details)
- [x] Sample events, articles and career tools removed from the menu (`/events`, `/blogs`, `/tools` need real content before they return)
- [ ] Real team photos on the About page
- [ ] A real password reset email and a real CV upload tested against the production SMTP and Cloudinary accounts

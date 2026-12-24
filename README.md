# Nectar Hub (v1.0)
*(formerly Sakol Universe)*

**Nectar Hub** is a hiring platform. Job seekers find and apply for jobs, employers post jobs and manage applicants, and administrators keep the platform trustworthy.

Employee management (attendance, shifts, leave, employee records) is out of scope and has been removed. Databases created by earlier versions keep those tables and their data; the application no longer reads them.

---

## 🌟 Key Capabilities

- **Public Job Portal**: Fast faceted search, job details, and category/location filtering.
- **Job Seeker Experience**: Resume & avatar uploads, skills/education/experience portfolios, saved jobs, application status tracking, and interview schedules.
- **Employer Recruitment**: Company profile, job publishing, applicant review, interview scheduling, and marking candidates as hired or rejected.
- **Roles & Tenant Isolation**: Platform roles (`ADMIN`, `EMPLOYER`, `JOB_SEEKER`) and company-scoped roles (`HR`, `RECRUITER`), with each company's data isolated from the others.
- **Transactional Email System**: Unified email service supporting SMTP, Mock, and Development providers with failure isolation (business actions never fail if email provider is down).
- **Security & Immutable Audit Trail**: Append-only audit logs capturing critical mutations, failed logins, and administrative actions without logging passwords or secrets.
- **Analytics & Reporting**: Platform-level and company-level analytics with conversion funnels and CSV report exports.
- **Company Admin Portal V1 (Recruitment Hub)**: Dedicated employer portal focused exclusively on hiring and talent acquisition.
  - **Company Lifecycle & Verification**: Multi-state approval engine (`PENDING`, `ACTIVE`, `REJECTED`, `SUSPENDED`). In-app status screen with direct re-submission modal. Edits to company name or registration number trigger re-verification.
  - **Job Lifecycle Management**: Draft, Published, Paused, Closed, and Archived statuses. Detailed workplace types, compensation models, vacancy counts, and skill tag management.
  - **Applicant Review Funnel**: Dual Table and Kanban views across hiring stages (`APPLIED`, `REVIEWING`, `SHORTLISTED`, `INTERVIEWING`, `OFFERED`, `HIRED`, `REJECTED`). Frozen candidate snapshot at application time.
  - **Application-Linked Messaging**: Real-time communication tied strictly to job applications with email notifications.
  - **Recruitment Analytics & Privacy-Preserving Export**: Aggregated funnel metrics, candidate source breakdown, and CSV report export strictly excluding personal candidate data or CV links.

---

## 🏗️ Architecture & Tech Stack

```
+-------------------------------------------------------------+
|                         Nectar Hub                          |
+-------------------------------------------------------------+
|  Frontend (Client)                                          |
|  - React 19 + TypeScript + Vite                             |
|  - React Router v7 (Lazy routes, Role-based protection)     |
|  - TanStack Query (Server state caching)                    |
|  - Lucide Icons + Responsive CSS UI                         |
+-------------------------------------------------------------+
                              │ REST APIs (JSON)
+-----------------------------▼-------------------------------+
|  Backend (Server)                                           |
|  - Node.js + Express                                        |
|  - Security: Helmet, CORS, Express Rate Limit, bcryptjs     |
|  - Authentication: JWT Bearer Tokens (7-day validity)       |
|  - Authorization: RBAC & Company-Scoped Permission Engine   |
|  - Validation: Zod schemas for all mutations                |
|  - Uploads: Multer + Cloudinary (Safe extension filters)    |
|  - Email: Transports (SMTP, Mock, Dev) with failure guard   |
|  - Audit: Immutable append-only audit trail                 |
|  - Health: GET /api/health (DB probe + uptime)              |
+-------------------------------------------------------------+
                              │ Sequelize ORM
+-----------------------------▼-------------------------------+
|  Database (PostgreSQL)                                      |
|  - Relational Schema with Foreign Keys & Cascade Protections|
|  - Chronological Umzug Migrations                           |
|  - Strict Multi-Tenant Isolation by Company ID              |
+-------------------------------------------------------------+
```

---

## 📋 Prerequisites & Requirements

- **Node.js**: 20.19+ on Node 20 or 22.12+ on Node 22 and newer
- **PostgreSQL**: v14.0 or higher
- **Cloudinary Account**: For file uploads (avatars, resumes, logos)
- **SMTP Service**: (Optional in dev/test; Mailtrap, SendGrid, Amazon SES, or custom SMTP for production)

---

## ⚙️ Environment Variables

### Backend Configuration (`server/.env`)

Copy `server/.env.example` to `server/.env`:

```env
# Server Port & Mode
PORT=5001
NODE_ENV=development
# Number of reverse proxies in front of the API; needed for correct rate limiting
TRUST_PROXY=0

# Database Connection
DB_HOST=localhost
DB_PORT=5432
DB_NAME=sakol_universe
DB_USER=postgres
DB_PASSWORD=your_secure_password_here
# Alternatively:
# DATABASE_URL=postgres://user:password@host:5432/sakol_universe?sslmode=require

# Authentication & JWT
JWT_SECRET=your_super_secret_jwt_key_at_least_32_characters_long
JWT_EXPIRES_IN=7d

# Frontend CORS Origin (comma-separated for multiple origins)
CLIENT_URL=http://localhost:5173

# Cloudinary Storage (UPLOAD_PROVIDER=mock accepts uploads without storing them; not allowed in production)
UPLOAD_PROVIDER=cloudinary
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

# Transactional Email System ('smtp' | 'mock' | 'development')
EMAIL_PROVIDER=mock
EMAIL_FROM=noreply@nectarhub.com
EMAIL_FROM_NAME="Nectar Hub"
SMTP_HOST=smtp.mailtrap.io
SMTP_PORT=587
SMTP_USER=your_smtp_username
SMTP_PASSWORD=your_smtp_password
SMTP_SECURE=false
```

### Frontend Configuration (`client/.env`)

Copy `client/.env.example` to `client/.env`:

```env
# API Base URL (defaults to http://localhost:5001/api in development, /api in production)
VITE_API_URL=http://localhost:5001/api
```

---

## 🚀 Installation & Local Development

### 1. Clone Repository
```bash
git clone https://github.com/palorkjork168/nectar-hub.git
cd nectar-hub
```

### 2. Backend Setup & Migrations
```bash
cd server
npm ci
cp .env.example .env
# Edit .env with your PostgreSQL credentials

# Run database migrations
npm run db:migrate
npm run db:migrate:status
```

### 3. Frontend Setup
```bash
cd ../client
npm ci
cp .env.example .env
```

### 4. Running the Application Locally
In terminal 1 (Backend):
```bash
cd server
npm run dev
# Server runs at http://localhost:5001
# Health check: http://localhost:5001/api/health
```

In terminal 2 (Frontend):
```bash
cd client
npm run dev
# Client runs at http://localhost:5173
```

---

## 🧪 Testing & Verification

### Local sample data

After starting the development backend once to create its tables and default roles, run:

```bash
cd server
npm run db:seed:demo
```

This adds fictional Cambodian businesses and connected recruitment records: about 10 per business table, plus 21 users for separate employer, job seeker, and administrator accounts. Existing records and passwords are preserved, and rerunning the script does not duplicate its sample records. Roles, permissions, and platform settings keep their application defaults. The script requires a local database and `NODE_ENV=development`.

Demo accounts all start with password `NectarDemo!2026` (or set `SEED_DEMO_PASSWORD` before the first seed):

| Portal | Email |
| --- | --- |
| Administrator | `sothea.nhem@nectar.example` |
| Employer | `sokha.chan@nectar.example` |
| Job seeker | `dara.sok@nectar.example` |

All sample email addresses use reserved example domains. No emails are sent by this script. Uploaded CVs, avatars, and registration documents are left empty instead of linking to nonexistent files.

### Backend regression tests

Use a disposable PostgreSQL database and a locally running backend configured against it. The suites create and modify test records. The suites use the same `PORT` as the backend (`5001` by default). Start that backend with `EMAIL_PROVIDER=mock` and `UPLOAD_PROVIDER=mock` so no real emails or uploads are sent, and run both from this checkout because the tests read the mock mailbox file. The database user must be allowed to create databases, because one suite sets up a temporary empty one.

```bash
cd server
npm test
```

The suite list lives in [server/run_all_tests.js](server/run_all_tests.js). To run the Company Admin workflow independently from the repository root, use `node server/test_company_admin_v1.js`.

### Frontend checks

```bash
cd client
npm run lint
npm run build
```

---

## 🚢 Production Deployment Guide

1. **Environment**: Set `NODE_ENV=production` on the server.
2. **Secrets**: Set high-entropy `JWT_SECRET` and genuine `DATABASE_URL` (with SSL), `CLOUDINARY_*` keys, and `SMTP_*` credentials.
3. **Database Migrations**: Always execute migrations prior to booting the app:
   ```bash
   npm run db:migrate
   ```
   This also creates the full schema on an empty database.
   After the first start, register your own account on the site and make it the first admin:
   ```bash
   node assign_admin.js you@example.com
   ```
   Existing databases, including development ones, also need this command after an update that adds migrations.
4. **Email**: Set `EMAIL_PROVIDER=smtp` and the `SMTP_*` values. Password resets and the contact form need it. Then set the support email in Admin > Settings; contact messages go there. Links in emails use the first address in `CLIENT_URL`.
5. **Proxy**: Set `TRUST_PROXY` to the number of proxies in front of the API, otherwise all visitors share one rate limit.
6. **Health Probe**: Configure container or load balancer health check to probe:
   ```http
   GET /api/health
   ```
   A healthy service returns HTTP 200 with `{ "status": "ok", "database": "connected" }`.
7. **Run it**, either way:
   - **Docker (simplest)**: the [Dockerfile](Dockerfile) builds one container where the API also serves the website. It applies migrations before each start. Set `CLIENT_URL` to the public address.
     ```bash
     docker build -t nectar-hub .
     docker run --env-file production.env -p 5001:5001 nectar-hub
     ```
     Do not put quotes around values in `production.env`; Docker keeps them as part of the value.
   - **Separately**: run `npm start` in `server` under a process manager, and host `client/dist` (`npm run build`) on a CDN or Nginx. Send `/api` to the backend, or build with `VITE_API_URL` set to the API address. Every other path must fall back to `index.html`.
8. **HTTPS**: Put the app behind HTTPS (most hosts do this for you). Sign-in tokens and CVs must not travel over plain HTTP.

---

## 📄 License
ISC License.

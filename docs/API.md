# Nectar Hub API Documentation
*(formerly Sakol Universe)*

This document outlines the RESTful API endpoints available in Nectar Hub, specifying authentication requirements, role/permission requirements, and request/response specifications.

---

## Base URL
- Development: `http://localhost:5001/api`
- Production: `https://<your-domain>/api`

---

## Authentication & Session
Authentication uses JWT Bearer tokens passed via the `Authorization: Bearer <token>` HTTP header.

### `GET /api/health`
- **Auth**: None (Public)
- **Description**: Probes backend service health and live PostgreSQL database connectivity.
- **Response** `200 OK`:
  ```json
  {
    "success": true,
    "status": "ok",
    "timestamp": "2026-09-22T16:00:00.000Z",
    "database": "connected"
  }
  ```

### `POST /api/auth/register`
- **Auth**: None (Public)
- **Rate Limit**: 100 requests per 15 minutes
- **Body**:
  ```json
  {
    "name": "Jane Doe",
    "email": "jane@example.com",
    "password": "StrongPassword123!",
    "role": "JOB_SEEKER" | "EMPLOYER"
  }
  ```
- **Response** `201 Created`:
  ```json
  {
    "success": true,
    "data": {
      "user": { "id": "uuid", "name": "Jane Doe", "email": "jane@example.com" }
    }
  }
  ```

### `POST /api/auth/login`
- **Auth**: None (Public)
- **Rate Limit**: 100 requests per 15 minutes
- **Body**:
  ```json
  {
    "email": "jane@example.com",
    "password": "StrongPassword123!"
  }
  ```
- **Response** `200 OK`:
  ```json
  {
    "success": true,
    "token": "jwt.token.here",
    "user": {
      "id": "uuid",
      "name": "Jane Doe",
      "email": "jane@example.com",
      "roles": ["JOB_SEEKER"]
    }
  }
  ```

### `GET /api/auth/me`
- **Auth**: Bearer Token
- **Description**: Returns authenticated user profile, global roles, permissions, and company-scoped roles.
- **Response** `200 OK`:
  ```json
  {
    "success": true,
    "user": {
      "id": "uuid",
      "name": "Jane Doe",
      "email": "jane@example.com",
      "roles": ["EMPLOYER"],
      "permissions": ["jobs.create", "jobs.edit"],
      "companyRoles": [{ "companyId": "uuid", "role": "HR" }]
    }
  }
  ```

---

## Companies

### `POST /api/companies`
- **Auth**: Authenticated (`EMPLOYER` or `ADMIN`)
- **Body**: `{ "name": "Acme Corp", "description": "...", "website": "https://acme.com", "location": "Phnom Penh" }`
- **Response**: `201 Created`

### `GET /api/companies/my`
- **Auth**: Authenticated (`EMPLOYER`)
- **Response**: `200 OK` (User's owned company)

### `GET /api/companies/:id`
- **Auth**: None (Public)
- **Response**: `200 OK`

### `PUT /api/companies/:id`
- **Auth**: Authenticated (Company Owner or `ADMIN`)
- **Body**: Company fields to update
- **Response**: `200 OK`

---

## Jobs

### `GET /api/jobs`
- **Auth**: None (Public)
- **Query Params**: `search`, `type`, `location`, `page`, `limit`
- **Response**: `200 OK` (Only `PUBLISHED` jobs returned publicly)

### `GET /api/jobs/filters`
- **Auth**: None (Public)
- **Response**: `200 OK` with `industries`, `companies` and `categories` that have open jobs. Each option has `value`, `label` and `count`; pass the `value` to `GET /api/jobs` as `industry`, `company` or `category_id`.

Jobs stop being public after their `application_deadline` day. Without a deadline they expire a number of days after publishing (`job_auto_expire_days` in the admin settings). Employers see `is_expired: true`; publishing the job again restarts the period.

### `GET /api/jobs/:id`
- **Auth**: Optional
- **Behavior**: Published jobs of approved companies are public. Any other job returns `404` unless the caller belongs to the company, is an admin, or has applied to it. Only public company fields are returned, and a hidden salary is `null` for everyone outside the company. `GET /api/jobs/:id/skills` follows the same rules.
- **Response**: `200 OK`

### `POST /api/jobs`
- **Auth**: Authenticated (`EMPLOYER`, `RECRUITER`, `ADMIN`)
- **Body**: `{ "companyId": "uuid", "title": "Software Engineer", "type": "FULL_TIME", "workplaceType": "REMOTE", "description": "...", "location": "...", "salaryMin": 1500, "salaryMax": 2500 }`
- **Response**: `201 Created`

### `PUT /api/jobs/:id`
- **Auth**: Authenticated (Owner, `RECRUITER`, `ADMIN`)
- **Body**: `{ "status": "PUBLISHED" | "CLOSED" | "DRAFT", ... }`
- **Response**: `200 OK`

### `POST /api/jobs/:id/skills` & `DELETE /api/jobs/:id/skills/:skillId`
- **Auth**: Authenticated (Company Job Manager)
- **Body**: `{ "skillId": "uuid", "isMandatory": true, "proficiency": "INTERMEDIATE" }`

---

## Applications

### `POST /api/applications/jobs/:jobId/apply`
- **Auth**: Authenticated (`JOB_SEEKER`)
- **Body**: `{ "coverLetter": "..." }`
- **Response**: `201 Created` (Enforces unique application constraint; returns `409 Conflict` on duplicates)

### `GET /api/applications/my`
- **Auth**: Authenticated (`JOB_SEEKER`)
- **Response**: `200 OK`

### `GET /api/applications/jobs/:jobId`
- **Auth**: Authenticated (Company Reviewer)
- **Response**: `200 OK`

### `PATCH /api/applications/:id/status`
- **Auth**: Authenticated (Company Reviewer)
- **Body**: `{ "status": "REVIEWING" | "INTERVIEW" | "ACCEPTED" | "REJECTED" }`
- **Response**: `200 OK`

---

## Candidate Profiles

### `GET /api/profile/me` & `PUT /api/profile/me`
- **Auth**: Authenticated (`JOB_SEEKER`)
- **Body**: `{ "title": "Full Stack Dev", "bio": "...", "phone": "+855...", "portfolioUrl": "..." }`

### `POST /api/profile/avatar`
- **Auth**: Authenticated (`JOB_SEEKER`)
- **Payload**: `multipart/form-data` with `avatar` image file (PNG/JPEG/WEBP <= 5MB)

### `POST /api/profile/resume`
- **Auth**: Authenticated (`JOB_SEEKER`)
- **Payload**: `multipart/form-data` with `resume` document file (PDF <= 10MB)

### `POST /api/profile/skills`, `POST /api/profile/education`, `POST /api/profile/experience`
- **Auth**: Authenticated (`JOB_SEEKER`)
- **CRUD**: Full CRUD for candidate career assets

---

## Password Reset, Contact & Public Data

### `POST /api/auth/forgot-password`
- **Body**: `{ "email": "..." }`
- **Response**: Always `200 OK`, whether or not the account exists. Emails a link that works once and expires in 1 hour.

### `POST /api/auth/reset-password`
- **Body**: `{ "token": "...", "password": "..." }`
- **Response**: `200 OK`, and every existing session ends. `400` if the link is invalid, used or expired.

### `POST /api/contact`
- **Body**: `{ "name": "...", "email": "...", "subject": "...", "message": "..." }`
- **Response**: `200 OK` when emailed to the support address, `502` when the email could not be sent.

### `GET /api/settings/public` and `GET /api/categories`
- **Auth**: None (Public)

---

## Hiring

Hiring is an application status. Use `PATCH /api/applications/:id/status` with `{ "status": "HIRED" }`. The candidate receives a `CANDIDATE_HIRED` notification and email; no other records are created.

---

## In-App Notifications

### `GET /api/notifications`
- **Auth**: Authenticated (All users)
- **Response**: `200 OK` with user-isolated notifications

### `GET /api/notifications/unread-count`
- **Auth**: Authenticated
- **Response**: `200 OK` `{ "unreadCount": 3 }`

### `PATCH /api/notifications/:id/read`
- **Auth**: Authenticated (Strict recipient ownership checked)

### `PATCH /api/notifications/read-all`
- **Auth**: Authenticated

---

## Analytics & Reporting

### `GET /api/analytics/admin/overview`
- **Auth**: Authenticated (`ADMIN`)
- **Query Params**: `from`, `to`
- **Response**: Platform-wide metrics, distribution charts, user/company trends.

### `GET /api/analytics/company/:companyId/overview`
- **Auth**: Authenticated (Company Owner, HR, Recruiter, Admin)
- **Query Params**: `from`, `to`
- **Response**: Job metrics, recruitment funnel, and top jobs.

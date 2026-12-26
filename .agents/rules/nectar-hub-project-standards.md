# Nectar Hub — Workspace Project Standards & Product Boundaries

This rule defines mandatory technical, architectural, product, and safety standards for all AI agents and engineers working on the **Nectar Hub** codebase.

---

## 1. Product Boundaries (V1 Scope)

- **Recruitment & Job Marketplace Platform Only**: Nectar Hub V1 focuses strictly on talent acquisition, company profiles, job listings, candidate applications, interview pipelines, application-linked messaging, and recruitment analytics.
- **No Employee Management**: Do **NOT** add employee records, attendance, GPS check-in/out, geofencing, leave, shifts, departments/positions, payroll, or an employee portal. This code was deliberately removed; do not restore it. "Hired" is only the final application status.
- **Data Preservation**: Older databases still contain workforce tables. The application ignores them. Do not drop them without explicit user consent.
- **Applicants Only**: Employers see candidates who applied to their jobs. Do not add candidate search without explicit user consent.
- **Design Protection**: Do **NOT** redesign, refactor, or alter the already-approved **Super Admin Portal** or **Company Admin Portal** UI/UX without explicit user consent.

---

## 2. Design System & Brand Identity

- **Brand Tokens & Assets**: Adhere strictly to existing Nectar Hub brand assets and tokens:
  - Official colors: Taken from the logo: coral `#f58651` (primary), honey `#ffe07c`, deep coral `#b4481c` for text on white, surface backgrounds, and neutral borders.
  - Typography: `Onest`, `Bricolage Grotesque`, and `Space Mono`.
  - Component assets: Always reuse `<NectarLogo />` (`client/src/components/brand/NectarLogo.tsx`) and verified SVG/PNG assets. Do not fabricate or import unofficial logos.
- **Theme Architecture**: Respect the existing dual light/dark theme system (`data-theme="light"` / `data-theme="dark"`). Always use CSS variables (`var(--color-bg-primary)`, `var(--color-surface)`, `var(--color-text-primary)`, `var(--color-border)`). Never hardcode static hex values that break in opposing themes.
- **UX Principles**: Keep interfaces clean, minimal, accessible, responsive, and concise. Avoid redundant explanatory paragraphs, verbose labels, and cluttered card layouts.

---

## 3. Architecture & Code Integrity

- **Inspect Before Modifying**: Always read and verify existing architecture, routes, database models, and shared components before introducing changes.
- **Reuse Over Invention**: Reuse existing shared components (`BackButton`, `Modal`, `Pagination`, `SkeletonCard`, etc.) and established design patterns.
- **Zero Fabrication**: Never invent imaginary APIs, database fields, environment variables, third-party libraries, or fictitious business rules. If an endpoint or schema attribute is missing, implement it consistently with the established codebase conventions and document the addition.
- **No Unsolicited Rewrites**: Modify only files strictly relevant to the task. Maintain documentation integrity and preserve unrelated existing code and docstrings.

---

## 4. Security, Multi-Tenancy & Authorization

- **Server-Side Enforcement**: All authentication, role-based authorization (RBAC), and company tenant ownership must be strictly enforced on the backend, never relying solely on frontend route guards or hidden UI elements.
- **Tenant Isolation**: Prevent IDOR (Insecure Direct Object Reference) and cross-tenant data leakage. Ensure all company queries filter by `company_id` and verify that the acting user has ownership or explicit permission.
- **Data Protection**:
  - Guard candidate CVs, portfolio documents, and application notes.
  - Protect private application-linked conversations. Super Admin exceptional access requires mandatory audit logging with documented justification.
  - Exclude candidate PII (email, phone, CV URLs) from aggregated CSV exports and general analytics reports.
- **Data Preservation**:
  - Preserve immutable `candidate_snapshot` payloads frozen at the time of application submission.
  - Append audit history to application timelines without mutating past stage entries.

---

## 5. Operations & Safety Protocols

- **Destructive Commands & Migrations**: Always ask before running destructive database commands (`DROP`, `force: true`, `TRUNCATE`), executing production migrations, deploying, force pushing (`git push --force`), or executing destructive Git resets.
- **Pre-Implementation Alignment**: For significant architectural or feature changes, present a clear implementation plan, affected files, potential risks, and verification steps before writing code.
- **Honest Test Reporting**: Only report actual results from tests and verification commands that were genuinely executed. Never claim tests passed unless they were run and verified.


# High-Level Design (HLD) — boAt Warranty Hub

## 1. Overview

boAt Warranty Hub is a full-stack Next.js (App Router) application backed by PostgreSQL (Prisma ORM), NextAuth.js v4 (Credentials + Google OAuth), and Google Cloud Storage (warranty PDFs). Customers can register, sign in, look up warranty status by serial number, view/request repairs, and download signed warranty PDFs. Administrators manage products, repair tickets, notifications, PDF uploads, and system diagnostics.

## 2. System Architecture

```text
                    Customer / Admin Browser
                               │
                               ▼
              Next.js Frontend (App Router UI)
  (/, /login, /signup, /home, /warranty-result, /repair, /admin/*)
                               │
                               ▼
           Edge Middleware (boat-warranty-hub/middleware.js)
        • Public allow-list (/api/health, /api/auth/*, GET /api/warranty/[serial])
        • JWT gate for protected APIs and /admin, /add-product pages
                               │
                               ▼
           API Route Handlers (app/api/**/route.js)
        • Server-side auth/RBAC/ownership checks (lib/authz.js)
        • Zod input validation (lib/validations.js)
        • Centralized error handling (lib/errors.js)
                               │
                               ▼
                Service Layer (services/**)
   ┌───────────────┬───────────┼──────────────┬───────────────────┐
   ▼               ▼           ▼              ▼                   ▼
auth.service   products   warranty &     upload.service   hoistingDiagnostics
  (bcrypt +     service     repair                          service
   OAuth)                   services                      (ADMIN diagnostics)
   │               │           │              │
   └───────────────┴───────────┘              ▼
                   │                Google Cloud Storage
                   ▼               (lib/storage.js, V4 URLs)
        Repository Layer (repositories/**)
                   │
                   ▼
          Prisma ORM (lib/prisma.js)
                   │
                   ▼
              PostgreSQL
```

## 3. Core Subsystems

| Component | Responsibility |
| --- | --- |
| **Frontend (Next.js App Router)** | Responsive customer and admin interfaces communicating with live `/api/*` endpoints via `fetch` and `next-auth/react`. |
| **Authentication (NextAuth.js v4)** | Stateless JWT sessions (`maxAge: 24h`) supporting Credentials (`bcryptjs`) and conditional Google OAuth 2.0 (`lib/auth.js`). |
| **Authorization (RBAC + Ownership)** | Two-tier enforcement in `middleware.js` and `lib/authz.js` (`requireAuth`, `requireAdmin`, `requireOwnerOrAdmin`). Enforces `USER` vs `ADMIN` roles and per-user `Product.userId` ownership. |
| **API Layer (`app/api/**`)** | Thin route handlers performing auth checks, Zod validation, service invocation, and safe error translation (`lib/errors.js`). |
| **Service Layer (`services/**`)** | Encapsulates business rules: warranty expiry evaluation, duplicate checks, password hashing, OAuth account linking, notification mapping, and file sanitization. |
| **Repository Layer (`repositories/**`)** | Isolates all Prisma database queries (`User`, `Product`, `Repair`). |
| **Database (PostgreSQL + Prisma 7)** | Relational persistence using `@prisma/adapter-pg` with migrations in `prisma/migrations/`. |
| **External Integrations** | Google OAuth 2.0 (identity), Google Cloud Storage (private PDF storage + 15-minute signed URLs), Nodemailer SMTP helper (`services/email.service.js`, not yet wired to API routes). |
| **Diagnostics & Hoisting Engine** | Admin-only telemetry, rule evaluation, and JavaScript hoisting introspection (`services/hoistingDiagnostics.service.js`). |
| **Structured Logging (Pino)** | Request, auth, authorization, and error logging (`lib/logger.js`) without exposing secrets, passwords, or tokens. |

## 4. Major System Interactions

### Customer Warranty Lookup & Repair Request
1. Customer signs in via Credentials or Google OAuth (`/login`).
2. Enters serial number on `/home` → navigates to `/warranty-result?serial=...`.
3. Frontend calls `GET /api/warranty/[serial]` (public read) → `warranty.service` → `product.repository` → PostgreSQL.
4. Customer views repair history (`GET /api/warranty/[serial]/repairs`), submits a repair (`POST /api/warranty/[serial]/repairs`), or downloads PDF (`GET /api/products/[id]/warranty-pdf`). All three require authentication and pass `requireOwnerOrAdmin(product.userId)`.

### Admin Management Flow
1. Admin authenticates at `/admin/login` (verified role `ADMIN`).
2. Middleware and handler guards authorize access to `/admin`, `/add-product`, `/api/dashboard/stats`, `/api/admin/notifications`, mutating `/api/products*`, `/api/repairs*`, PDF upload (`POST /api/products/[id]/warranty-pdf`), and `/api/diagnostics/*`.
3. Uploaded PDFs are validated (MIME type, ≤5 MB, `%PDF-` magic bytes), stored in GCS under a sanitized key, and recorded in PostgreSQL.

## 5. CI/CD & Quality Gates
GitHub Actions (`.github/workflows/ci.yml`) runs on pushes and PRs to `main`, `master`, and `develop`:
1. `npx prisma validate`
2. `npx prisma generate`
3. `npm run lint`
4. `npm run test:coverage`
5. `npm run build`

# boAt Warranty Hub (`SW2627-Nextjs-cloud-Boat-Warranty-Portal`)

Centralized warranty verification, repair tracking, and certificate management portal built with **Next.js 16 (App Router)**, **PostgreSQL + Prisma 7**, **NextAuth.js v4 (Credentials + Google OAuth)**, **Google Cloud Storage**, and **Jest**.

## Team

| Member | Role |
| --- | --- |
| Sahaj Srivastava | Project Admin / Full Stack |
| Satvik | Team Member / Full Stack |

---

## Implemented Features

- **Customer Portal**
  - User registration (`/signup`) with Zod validation, duplicate-email conflict detection (`409`), bcrypt hashing, and forced `USER` role.
  - Sign-in (`/login`) with **Credentials (email or 10-digit phone + password)** and **Google OAuth 2.0** (shown when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are configured).
  - Serial-number warranty lookup (`/home`, `/warranty-result`) returning real database status (`ACTIVE`, `EXPIRED`, `INACTIVE`), dates, and repair aggregates.
  - Authenticated repair history view (`/repair?serial=...`), repair detail view (`/repair/[id]`), CSV export, and repair request submission for active products.
  - Signed-URL warranty certificate PDF download (`GET /api/products/[id]/warranty-pdf`) subject to ownership/admin checks.
- **Admin Dashboard**
  - Role-protected admin sign-in (`/admin/login`) and dashboard (`/admin`) with live PostgreSQL statistics and recent repair notifications.
  - Product creation (`/add-product`), product CRUD APIs (`/api/products`, `/api/products/[id]`), warranty lookup (`/admin/warranty-lookup`), repair history management (`/admin/repair-history`, `/admin/repair-history/[id]`).
  - Warranty certificate PDF upload/replacement to Google Cloud Storage (`POST /api/products/[id]/warranty-pdf`) with 5 MB limit, MIME type check, and `%PDF-` magic-byte verification.
  - Diagnostics & Hoisting Rule Execution Engine (`/api/diagnostics/system`, `/api/diagnostics/hoisting-engine`, `/api/diagnostics/rules`), restricted to `ADMIN`.
- **Security & RBAC**
  - Defense-in-depth authorization: enforced in **both** `middleware.js` (API + admin page routes) and independently inside **every** protected API route handler via `lib/authz.js`.
  - Roles: `USER` and `ADMIN` (client-supplied roles are stripped on registration and clamped on JWT creation).
  - Per-user resource ownership checks (`Product.userId`) preventing cross-user access to products, repairs, repair requests, and warranty PDFs.
  - Consistent error handling (`lib/errors.js`) mapping validation (`400`), auth (`401`), forbidden (`403`), missing (`404`), and duplicate/Prisma `P2002` (`409`) errors without leaking stack traces or raw database errors.
  - Safe redirect validation (`isSafeCallbackUrl`) on login callbacks.

---

## Architecture Overview

```text
Frontend (Next.js App Router Pages & Components)
        │
        ▼
Middleware (JWT check for protected APIs & /admin, /add-product pages)
        │
        ▼
API Route Handlers (boat-warranty-hub/app/api/**)
  • Independent auth/RBAC/ownership checks (lib/authz.js)
  • Zod validation (lib/validations.js)
  • Safe error mapping (lib/errors.js)
        │
        ▼
Service Layer (boat-warranty-hub/services/**)
  • Business logic, hashing, OAuth linking, warranty status, notifications
        │
        ▼
Repository Layer (boat-warranty-hub/repositories/**)
  • Prisma ORM queries (lib/prisma.js)
        │
        ├── PostgreSQL Database
        └── External Systems: Google OAuth 2.0, Google Cloud Storage, SMTP (Nodemailer)
```

---

## Technology Stack

- **Framework:** Next.js `16.2.10` (App Router), React `19.2.4`
- **Styling:** Tailwind CSS `4` + custom CSS
- **Database / ORM:** PostgreSQL, Prisma `7.8.0` (`@prisma/adapter-pg`, `pg`)
- **Authentication:** NextAuth.js `4.24.14` (JWT sessions, Credentials + Google OAuth), `bcryptjs`
- **Validation & Logging:** Zod `4.4.3`, Pino `10.3.1`
- **Cloud Storage:** `@google-cloud/storage` (V4 signed URLs)
- **Testing & Quality:** Jest `30`, React Testing Library, ESLint `9`
- **CI / Containerization:** GitHub Actions (`.github/workflows/ci.yml`), Docker / Docker Compose

---

## Local Setup

All application source code lives in `boat-warranty-hub/`.

### 1. Install dependencies

```bash
cd boat-warranty-hub
npm ci
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and replace placeholder values with real credentials (never commit `.env`):

```bash
cp .env.example .env
```

Required / optional variables (see [boat-warranty-hub/.env.example](boat-warranty-hub/.env.example)):

| Variable | Purpose | Required |
| --- | --- | --- |
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `NEXTAUTH_SECRET` | Random secret (`openssl rand -base64 32`) | Yes |
| `NEXTAUTH_URL` | Base URL (`http://localhost:3000` locally) | Yes |
| `GOOGLE_CLIENT_ID` | Google OAuth 2.0 Client ID | For Google Sign-In |
| `GOOGLE_CLIENT_SECRET` | Google OAuth 2.0 Client Secret | For Google Sign-In |
| `GOOGLE_CLOUD_PROJECT_ID` | GCP project ID | For PDF upload/download |
| `GOOGLE_CLOUD_BUCKET_NAME` | GCS bucket name | For PDF upload/download |
| `GOOGLE_APPLICATION_CREDENTIALS` | Path to local service account JSON | For local GCS |
| `GCP_SERVICE_ACCOUNT` | Base64-encoded service account JSON | For serverless GCS |
| `LOG_LEVEL` | Pino log level (default `info`) | Optional |

### 3. Database setup (Prisma)

Ensure PostgreSQL is running (for example via `docker compose up -d db`), then:

```bash
npx prisma validate
npx prisma generate
npx prisma migrate deploy   # or: npx prisma migrate dev
node prisma/seed.js         # creates default admin account if missing
```

### 4. Development & production commands

```bash
npm run dev            # Start local Next.js dev server on http://localhost:3000
npm run lint           # Run ESLint across app, components, lib, repositories, services
npm test               # Run Jest unit, API, RBAC, OAuth, and frontend tests
npm run test:coverage  # Run Jest with coverage report
npm run build          # prisma generate && next build
npm start              # Start production server
```

---

## Google OAuth 2.0 Setup

1. Open [Google Cloud Console](https://console.cloud.google.com/) and select or create a project.
2. Go to **APIs & Services → OAuth consent screen** and configure the app name, support email, and scopes (`openid`, `email`, `profile`).
3. Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID** (Application type: **Web application**).
4. Configure:
   - **Authorized JavaScript origins:**
     - `http://localhost:3000` (local development)
     - Your deployed HTTPS origin in production
   - **Authorized redirect URIs:**
     - `http://localhost:3000/api/auth/callback/google`
     - `https://<your-domain>/api/auth/callback/google`
5. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `boat-warranty-hub/.env` (or deployment environment variables).
6. Restart the app. NextAuth exposes Google in `/api/auth/providers`, and `/login` automatically renders the **Continue with Google** button.

**Account & Role Behavior**
- First-time Google sign-in creates a `User` with `password: null` and **always** assigns `role: "USER"`.
- Signing in with Google using an email that already exists links cleanly to the existing account without creating a duplicate and preserves its existing role and password.
- Unverified Google emails are rejected safely (`/login?error=OAuthAccountError`).
- When `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` are unset, Credentials login continues to work normally and the Google button stays hidden.

> **Note:** Live end-to-end Google OAuth sign-in requires valid Google Cloud credentials configured in the environment. Automated tests verify provider registration, missing-env handling, account linking, role assignment, and failure handling with mocks.

---

## Known Limitations

- **Live external integrations require credentials:** PostgreSQL migrations against a running database, Google OAuth browser sign-in, and Google Cloud Storage uploads/signed URLs cannot be executed without live credentials/infrastructure in the environment.
- **Unimplemented secondary UI pages:**
  - `/forgot-password` and `/reset-password` UI pages exist, but their backend API routes (`/api/auth/forgot-password`, `/api/auth/reset-password`) are not yet implemented.
  - `/contact` form currently simulates submission in the browser (`setTimeout`).
  - `/upload` is a placeholder page; admins upload warranty PDFs from `/admin/warranty-lookup`.
  - `UserNavbar` links to `/cart`, which has no page route yet.
- **Product ownership assignment UI:** `Product.userId` is enforced on backend APIs and supported by `POST/PUT /api/products`, but the `/add-product` UI form does not yet expose an owner user selector.

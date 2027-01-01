# Low-Level Design (LLD) — boAt Warranty Hub

## 1. Module Structure (`boat-warranty-hub/`)

| Layer | Files | Purpose |
| --- | --- | --- |
| **Auth & Security** | `middleware.js`, `lib/auth.js`, `lib/authz.js`, `lib/errors.js`, `lib/validations.js` | NextAuth options (Credentials + Google OAuth), JWT/page gating, server-side RBAC & ownership checks, typed errors, Zod schemas. |
| **Infrastructure** | `lib/prisma.js`, `lib/storage.js`, `lib/logger.js` | Prisma PostgreSQL client adapter (`log: ['error']` in prod), GCS upload/delete/signed URL helpers, Pino logger. |
| **Repositories** | `repositories/user.repository.js`, `repositories/product.repository.js`, `repositories/repair.repository.js` | Encapsulated Prisma CRUD and aggregate queries. |
| **Services** | `services/auth.service.js`, `services/products.service.js`, `services/warranty.service.js`, `services/repair.service.js`, `services/upload.service.js`, `services/dashboard.service.js`, `services/hoistingDiagnostics.service.js`, `services/frontendAuth.service.js`, `services/email.service.js` | Business logic, password hashing, OAuth linking, warranty status computation, admin notification formatting, diagnostics. |

---

## 2. Database Schema (`prisma/schema.prisma`)

- **`User`**
  - `id` (Int PK), `name` (VarChar 100), `email` (VarChar 255, Unique), `password` (VarChar 255, **nullable** for OAuth-only users), `phone` (VarChar 15, nullable), `role` (`Role`: `USER` | `ADMIN`, default `USER`), `products` (`Product[]`), `createdAt`, `updatedAt`.
- **`Product`**
  - `id` (Int PK), `serialNumber` (Unique), `productName`, `purchaseDate`, `warrantyExpiry`, `isActive` (default `true`), `warrantyPdfUrl` (nullable), `pdfUploadedAt` (nullable), `userId` (Int, nullable FK → `User.id`, `ON DELETE SET NULL`), `repairs` (`Repair[]`), `createdAt`, `updatedAt`.
- **`Repair`**
  - `id` (Int PK), `issue`, `repairStatus` (`RepairStatus`: `PENDING` | `IN_PROGRESS` | `COMPLETED` | `CANCELLED`, default `PENDING`), `estimatedCompletion` (nullable), `technicianNotes` (nullable), `serviceCenter` (nullable), `technician` (nullable), `repairDate`, `productId` (Int FK → `Product.id`, `ON DELETE CASCADE`), `createdAt`, `updatedAt`.

Latest migration: `20270101000000_oauth_password_and_product_owner` (drops `NOT NULL` on `User.password`, adds nullable `Product.userId` FK).

---

## 3. API Endpoints

| Method | Path | Access | Validation / Notes |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Returns service health JSON |
| `GET/POST` | `/api/auth/[...nextauth]` | Public | NextAuth handlers (Credentials + Google OAuth) |
| `POST` | `/api/auth/register` | Public | `registerSchema`; strips client `role`; bcrypt hash; `409` on duplicate |
| `POST` | `/api/auth/login` | Public | `loginSchema`; constant invalid-credentials message; strips `password` |
| `GET` | `/api/warranty/[serial]` | Public | Read-only warranty status & repair summary |
| `GET` | `/api/warranty/[serial]/repairs` | Auth + Owner/Admin | Returns repair history for product |
| `POST` | `/api/warranty/[serial]/repairs` | Auth + Owner/Admin | `customerRepairRequestSchema`; rejects inactive products |
| `GET` | `/api/products` | Auth | `ADMIN` sees all; `USER` sees own + unassigned (`userId == null`) |
| `POST` | `/api/products` | `ADMIN` | `productSchema`; `409` on duplicate serial |
| `GET` | `/api/products/[id]` | Auth + Owner/Admin | Positive integer ID check (`400`) |
| `PUT` | `/api/products/[id]` | `ADMIN` | `updateProductSchema` (non-empty partial update) |
| `DELETE` | `/api/products/[id]` | `ADMIN` | Positive integer ID check (`400`) |
| `POST` | `/api/products/[id]/warranty-pdf` | `ADMIN` | Multipart file; MIME `application/pdf`, `<= 5 MB`, `%PDF-` signature check; sanitized filename |
| `GET` | `/api/products/[id]/warranty-pdf` | Auth + Owner/Admin | Redirects to 15-minute GCS V4 signed URL |
| `POST` | `/api/repairs` | `ADMIN` | `createRepairSchema` |
| `GET` | `/api/repairs/[id]` | Auth + Owner/Admin | Positive integer ID check (`400`), `404` if missing |
| `PUT` | `/api/repairs/[id]` | `ADMIN` | `updateRepairSchema` |
| `DELETE` | `/api/repairs/[id]` | `ADMIN` | Positive integer ID check (`400`) |
| `GET` | `/api/dashboard/stats` | `ADMIN` | Live aggregate counts |
| `GET` | `/api/admin/notifications` | `ADMIN` | Recent repair tickets via `repair.service.getAdminNotifications` |
| `GET/POST` | `/api/diagnostics/hoisting-engine` | `ADMIN` | Hoisting analysis & `diagnosticPayloadSchema` evaluation |
| `GET/POST` | `/api/diagnostics/rules` | `ADMIN` | Rule catalog & `diagnosticPayloadSchema` evaluation |
| `GET` | `/api/diagnostics/system` | `ADMIN` | Runtime telemetry & health score |

---

## 4. Authentication & Google OAuth Flow

1. `buildAuthOptions(env)` in `lib/auth.js` always registers `CredentialsProvider` and conditionally registers `GoogleProvider` when both `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are non-empty.
2. **Credentials login:** `authorize()` calls `services/auth.service.loginUser()`. Rejects missing user, null password (OAuth-only accounts), or mismatched bcrypt hash with uniform `"Invalid email or password"`.
3. **Google OAuth sign-in:** `callbacks.signIn()` checks `account.provider === "google"` and calls `findOrCreateOAuthUser({ name, email, emailVerified })`:
   - Rejects missing/unverified email (`return "/login?error=OAuthAccountError"`).
   - Normalizes email to lowercase and queries `findUserByEmail`.
   - Existing account: links seamlessly, preserves DB `role` and `password`.
   - New account: inserts with `password: null` and forced `role: "USER"`.
4. **JWT & Session:** `callbacks.jwt()` clamps any unknown role to `"USER"`. `callbacks.session()` returns only safe fields (`id`, `name`, `email`, `role`, `image`) and returns `null` if `token.id` is missing. Session strategy is JWT (`maxAge: 86400`, `updateAge: 3600`).

---

## 5. Authorization Flow (Defense in Depth)

1. **Middleware (`middleware.js`)**
   - Blocks unauthenticated API requests with `401` and redirects unauthenticated `/admin` (except `/admin/login`) and `/add-product` page requests to `/admin/login`.
   - Blocks non-`ADMIN` tokens on admin APIs with `403` and redirects non-`ADMIN` page requests to `/home`.
2. **Route Handlers (`lib/authz.js`)**
   - `requireAuth(request)` — validates server session and allowed role enum (`USER`/`ADMIN`).
   - `requireAdmin(request)` — requires `ADMIN`.
   - `requireOwnerOrAdmin(ownerUserId, request)` — allows `ADMIN` or matching `ownerUserId`; returns `403` on mismatch.
3. **Frontend Guards**
   - `/admin`, `/add-product`, `/admin/warranty-lookup`, `/admin/repair-history`, and `/admin/repair-history/[id]` check both `status === 'authenticated'` and `session.user.role === 'ADMIN'`.

---

## 6. Error Handling (`lib/errors.js`)

- Operational errors extend `AppError`: `ValidationError` (`400`), `UnauthorizedError` (`401`), `ForbiddenError` (`403`), `NotFoundError` (`404`), `ConflictError` (`409`).
- Prisma errors map safely: `P2002` → `409`, `P2025` → `404`, `P2003` → `400`.
- Unexpected failures log metadata only (name, code, message, route) and return a generic `500` JSON response without stack traces or raw SQL/DB strings.
- `parsePositiveIntId()` rejects non-integer, zero, negative, and malformed IDs with `400`.
- `sanitizeFileNameSegment()` strips path traversal characters from uploaded PDF storage keys.

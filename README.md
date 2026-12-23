# TechPulse — Modern, Responsive & SEO-Friendly Blog System

[![.NET 10](https://img.shields.io/badge/.NET-10.0-512BD4?logo=dotnet&logoColor=white)](https://dotnet.microsoft.com/)
[![EF Core 10](https://img.shields.io/badge/EF%20Core-10.0-512BD4?logo=nuget&logoColor=white)](https://docs.microsoft.com/ef/)
[![MS SQL Server](https://img.shields.io/badge/Database-MS%20SQL%20Server-CC292B?logo=microsoftsqlserver&logoColor=white)](https://www.microsoft.com/sql-server)
[![Angular 18 SSR](https://img.shields.io/badge/Frontend-Angular%20SSR-DD0031?logo=angular&logoColor=white)](https://angular.dev/)
[![Quill 2.0.3](https://img.shields.io/badge/Editor-Quill%202.0.3-36C5F0?logo=quill&logoColor=white)](https://quilljs.com/)

A full-stack, SEO-optimized blog platform and multi-author CMS built with **.NET 10 Web API**, **Entity Framework Core 10**, **MS SQL Server**, **Angular 18 SSR**, and **self-hosted Quill Rich Text Editor 2.0.3**.

---

## Features

### Public Reader Experience & SEO
- **Angular SSR** (`@angular/ssr`) with client hydration so crawlers and social previews receive server-rendered HTML, Open Graph tags, Twitter cards, canonical links, and `BlogPosting` JSON-LD structured data.
- **Self-Hosted Frontend Assets**: Zero external CDN dependencies in `index.html`. Quill 2.0.3 (lazy-loaded dynamically in the browser), Remix Icon, Inter (`@fontsource/inter`), Outfit (`@fontsource/outfit`), and `highlight.js` styles are bundled directly from `node_modules`.
- **Environment-Aware SEO Endpoints**: XML sitemap (`/sitemap.xml` and `/api/sitemap/sitemap.xml`), RSS 2.0 feed (`/rss.xml` and `/api/sitemap/rss.xml`), and dynamic `/robots.txt` served using `SITE_URL` (Angular SSR) or `Site:FrontendUrl` (.NET API).
- **Rich Reading Experience**: Dark/light theme toggle, reading progress bar, auto-generated Table of Contents with smooth scrolling, `highlight.js` syntax highlighting, share buttons (Copy Link, X, LinkedIn), and related articles.
- **Discovery**: Category pages (`/category/:slug`), tag filtering by slug, full-text keyword search, sorting (`newest`, `views`, `oldest`), pagination, newsletter subscription, contact form, and moderated reader comments.

### Editorial CMS Studio (`/admin`)
- **Multi-Author RBAC**:
  - `Admin`: Full access including user account management (`/admin/users`), newsletter subscribers, categories, comments, messages, and all posts.
  - `Editor`: Dashboard, categories, comments, contact messages, and editing/publishing any article.
  - `Author`: Manage, edit, draft, schedule, and review revisions for their own articles only (`403 Forbidden` on other authors' posts).
- **Dashboard Overview**: Live database-wide metrics (live/scheduled/draft posts, total views across all posts, categories, unread messages, pending comments, newsletter subscribers, and active editorial team count).
- **Self-Hosted Quill 2.0.3 Post Editor**:
  - Dynamic browser-only `import('quill')` with direct image uploads and cover image uploads.
  - **Scheduled Publishing**: Optional future UTC `PublishedAt` date/time hides scheduled posts from public listings, categories, sitemap, and RSS until due.
  - **Revision History**: Automatic `PostRevision` snapshot created before every edit or restore, with optional change notes and one-click restore.
  - **Local Draft Auto-Save**: Debounced `localStorage` draft persistence (`draft:new` / `draft:post:{id}`) with restore/discard banner on reload.
  - Inline preview, full-article reader preview modal, raw HTML tab, slug preview, SEO meta fields, and toast/confirm feedback.
- **Article Management**: Filter by keyword and status (`All`/`Published`/`Scheduled`/`Draft`), quick publish/unpublish toggle, pagination, new-tab reader preview icon, and confirmation dialogs.
- **Category Manager**: Create/edit/delete categories (`409 Conflict` when posts exist in a category).
- **Comment Moderation, Contact Inbox, Newsletter Admin & Author Profile**: Full moderation queue, read/unread inbox, CSV subscriber export, avatar uploads, and password updates.

### Authentication, Email, Storage & Observability
- **Rotating Refresh Tokens & Short-Lived JWTs**: DB-backed SHA-256 hashed refresh tokens (`Jwt:ExpiryMinutes` default `60`, `Jwt:RefreshTokenDays` default `7`), server-side logout revocation, token rotation on refresh, and automatic single-flight token refresh in Angular `authInterceptor`.
- **Forgot / Reset Password Flow**: One-time SHA-256 hashed `PasswordResetToken` with expiration, `/forgot-password` and `/reset-password` pages, and automatic refresh token revocation on password reset or change.
- **SMTP Email Integration (`IEmailService`)**: Configurable SMTP delivery (`Email:Enabled=true`) with safe log fallback when disabled. Sends contact admin notifications, newsletter welcome emails, and password reset links.
- **Pluggable Media Storage (`IMediaStorageService`)**: Defaults to local disk (`Storage:Provider=Local`) with optional Azure Blob Storage (`Storage:Provider=AzureBlob`).
- **Observability**: Structured request logging with **Serilog** (`Serilog.AspNetCore`) and ASP.NET Core distributed tracing via **OpenTelemetry**.
- **Security Hardening**: BCrypt hashing, draft & scheduled post protection, server-side `HtmlSanitizer`, upload extension/MIME/magic-byte validation (max 5 MB), fixed-window rate limiting (`429`), security response headers, hidden exception details outside Development, and `/health` endpoint.

---

## Project Structure

```text
d:\Study\Blog\
├── .github/workflows/ci.yml        # GitHub Actions CI (backend, frontend tsc/build, Playwright E2E)
├── .env.example                    # Docker Compose & production environment template
├── docker-compose.yml              # Local stack: SQL Server 2022 + .NET 10 API + Angular SSR
├── docker-compose.prod.yml         # Production overlay: Caddy auto-HTTPS, closed DB/API host ports
├── deploy/Caddyfile                # Caddy reverse proxy with automatic TLS and security headers
├── scripts/
│   ├── backup-db.sh                # Compressed SQL Server backup with retention pruning
│   └── restore-db.sh               # SQL Server restore script from .bak archive
├── backend/
│   ├── Blog.slnx                   # .NET Solution file
│   ├── Dockerfile
│   ├── Blog.Core/                  # Entities (incl. RefreshToken, PasswordResetToken, PostRevision), DTOs, Interfaces
│   ├── Blog.Infrastructure/        # DbContext, Migrations, DbInitializer, Repositories, SMTP, Storage, Sanitizer
│   ├── Blog.Api/                   # Controllers, Middleware, Serilog, OpenTelemetry, Program.cs
│   └── Blog.Tests/                 # xUnit repository + WebApplicationFactory integration tests
└── frontend/
    ├── Dockerfile
    ├── playwright.config.ts        # Playwright E2E configuration
    ├── e2e/blog.spec.ts            # Smoke E2E specs (public + optional authenticated admin flow)
    ├── server.ts                   # Angular SSR Express server, dynamic /robots.txt & API proxy
    └── src/
        ├── environments/           # environment.ts (dev) & environment.prod.ts (prod)
        └── app/
            ├── core/               # Models, role guards, single-flight refresh interceptor, services
            ├── shared/             # Navbar, footer, post card, toast, confirm dialog
            ├── pages/              # Home, PostDetail, Search, Contact, Login, ForgotPassword, ResetPassword
            └── admin/              # Dashboard, PostList, PostEditor, Categories, Comments, Messages, Newsletter, Users, Profile
```

---

## Local Development Setup

### Prerequisites
- **.NET 10 SDK** (or newer with .NET 10 runtime)
- **Node.js 22+** & npm
- **MS SQL Server** (local instance or Docker container)

### 1. Backend Configuration (.NET 10 API)

`appsettings.Development.json` provides local development defaults. For production or custom local overrides, use **User Secrets** or **environment variables**:

```powershell
cd d:\Study\Blog\backend\Blog.Api
dotnet user-secrets init
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=localhost;Database=ModernBlogDb;Trusted_Connection=True;TrustServerCertificate=True;"
dotnet user-secrets set "Jwt:SecretKey" "YourStrongRandomSecretKey_AtLeast32Chars!"
dotnet user-secrets set "AdminSeed:Email" "admin@yourdomain.com"
dotnet user-secrets set "AdminSeed:Password" "YourStrongAdminPassword!"
```

Optional integrations (`Email:*` and `Storage:*`):
- Set `Email:Enabled=true` along with `Email:Host`, `Email:Port`, `Email:Username`, `Email:Password`, `Email:FromAddress`, and `Email:AdminNotificationTo` for SMTP.
- Set `Storage:Provider=AzureBlob` along with `Storage:AzureBlobConnectionString`, `Storage:AzureBlobContainer`, and optional `Storage:AzurePublicBaseUrl` for Azure Blob Storage.

In non-Development environments, `Jwt:SecretKey` (min 32 chars) and `ConnectionStrings:DefaultConnection` are **required** at startup.

### 2. Database Migrations & Run API

Migrations (`InitialCreate`, `AddEditorialAuthAndEmailFeatures`) run automatically on startup (legacy databases created via `EnsureCreatedAsync` are baselined automatically). To apply or add migrations manually:

```powershell
cd d:\Study\Blog\backend
dotnet ef migrations add <MigrationName> --project Blog.Infrastructure --startup-project Blog.Api --output-dir Migrations
dotnet ef database update --project Blog.Infrastructure --startup-project Blog.Api
dotnet run --project Blog.Api/Blog.Api.csproj
```

- **API Base URL**: `http://localhost:5234`
- **Swagger UI (Development)**: `http://localhost:5234/swagger`
- **Health Check**: `http://localhost:5234/health`
- **Sitemap / RSS / Robots**: `/sitemap.xml`, `/rss.xml`, `/robots.txt`

### 3. Frontend (Angular 18 SSR)

```powershell
cd d:\Study\Blog\frontend
npm install
npm start
```

- **Dev Server**: `http://localhost:4200`
- **Production SSR Build & Run**:
  ```powershell
  npm run build
  node dist/frontend/server/server.mjs
  ```

---

## Automated Testing

### Backend (.NET xUnit)

```powershell
cd d:\Study\Blog\backend
dotnet test Blog.Tests/Blog.Tests.csproj
```

Tests run against an isolated in-memory SQLite database via `WebApplicationFactory<Program>` and cover HTML sanitization, slug uniqueness, reading time, draft & scheduled post protection, atomic view counts, refresh token rotation & logout revocation, password reset flow & token reuse rejection, multi-author RBAC, revision snapshot & restore, SMTP email recording, comment moderation, contact/newsletter validation, dashboard stats, SEO endpoints, and image upload magic-byte checks.

### Frontend E2E (Playwright)

```powershell
cd d:\Study\Blog\frontend
npx playwright install chromium
npm run test:e2e
```

By default, tests target `http://localhost:4000` (override with `BASE_URL`). To include the authenticated admin flow (`Dashboard`, `Users`, `Quill editor`), set `E2E_ADMIN_EMAIL` and `E2E_ADMIN_PASSWORD`.

---

## Docker Compose & Production Deployment

### Local Container Stack

Copy `.env.example` to `.env`, replace the placeholder values, and run:

```powershell
docker compose up --build
```

- **Frontend (SSR + reverse proxy)**: `http://localhost:4000`
- **Backend API**: `http://localhost:5234`
- **SQL Server**: `localhost:1433`

### Production Deployment (Caddy Auto-HTTPS)

Set `DOMAIN`, `SITE_FRONTEND_URL=https://<your-domain>`, and strong secrets in `.env`, then run:

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

The production overlay adds a **Caddy** reverse proxy (`80`/`443`) with automatic TLS and security headers while removing directly exposed SQL Server (`1433`) and API (`5234`) host ports.

### Database Backup & Restore

```bash
# Create compressed backup (default retention: 14 days in ./backups)
MSSQL_SA_PASSWORD='...' ./scripts/backup-db.sh ./backups 14

# Restore from a backup archive
MSSQL_SA_PASSWORD='...' ./scripts/restore-db.sh ./backups/ModernBlogDb_YYYYMMDD_HHMMSS.bak
```

---

## Key REST API Endpoints

| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Service health check | Public |
| `GET` | `/api/posts` | Paged posts (`category`, `tag`, `search`, `sort`, `status`, `mine`) | Public (drafts/scheduled: Staff) |
| `GET` | `/api/posts/{slug}` | Single post detail + atomic view increment | Public (drafts/scheduled: Staff) |
| `GET` | `/api/posts/{slug}/related` | Related live published posts | Public |
| `GET` | `/api/posts/id/{id}` | Post detail by ID | Staff (Author: own only) |
| `POST` / `PUT` / `DELETE` | `/api/posts` | Create / update / delete post (creates revision on update) | Staff (Author: own only) |
| `PATCH` | `/api/posts/{id}/publish` | Quick publish / unpublish toggle | Staff (Author: own only) |
| `GET` | `/api/posts/{id}/revisions` | List post revision snapshots | Staff (Author: own only) |
| `POST` | `/api/posts/{id}/revisions/{revisionId}/restore` | Restore a revision snapshot | Staff (Author: own only) |
| `POST` | `/api/posts/{id}/comments` | Submit comment (pending moderation) | Public (rate-limited) |
| `GET` / `PUT` / `DELETE` | `/api/comments` | List, approve, reject, delete comments | Admin / Editor |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/categories` | Manage categories (`409` if non-empty) | Public GET / Admin, Editor write |
| `POST` | `/api/uploads/image` | Upload validated image (Local or Azure Blob, max 5 MB) | Staff |
| `POST` | `/api/contact` | Submit contact inquiry (+ optional email notification) | Public (rate-limited) |
| `GET` / `PUT` / `DELETE` | `/api/contact` | Manage inquiries | Admin / Editor |
| `POST` | `/api/newsletter/subscribe` | Subscribe to newsletter (+ welcome email) | Public (rate-limited) |
| `GET` / `DELETE` | `/api/newsletter/subscribers` | Manage subscribers | Admin |
| `POST` | `/api/auth/login` | Authenticate & issue JWT + refresh token | Public (rate-limited) |
| `POST` | `/api/auth/refresh` | Rotate refresh token & issue new JWT | Public (rate-limited) |
| `POST` | `/api/auth/logout` | Revoke refresh token | Public |
| `POST` | `/api/auth/forgot-password` | Request one-time password reset email | Public (rate-limited) |
| `POST` | `/api/auth/reset-password` | Reset password with one-time token | Public (rate-limited) |
| `GET` / `PUT` | `/api/auth/me`, `/profile`, `/change-password` | Account profile & password management | Authenticated |
| `GET` / `POST` / `PUT` | `/api/users` | Manage editorial team roles & activation | Admin |
| `GET` | `/api/dashboard/stats` | Full DB-wide dashboard metrics | Admin / Editor |
| `GET` | `/sitemap.xml`, `/rss.xml`, `/robots.txt` | SEO sitemap, RSS feed & robots | Public |

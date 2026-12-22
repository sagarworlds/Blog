# TechPulse — Modern, Responsive & SEO-Friendly Blog System

[![.NET 10](https://img.shields.io/badge/.NET-10.0-512BD4?logo=dotnet&logoColor=white)](https://dotnet.microsoft.com/)
[![EF Core 10](https://img.shields.io/badge/EF%20Core-10.0-512BD4?logo=nuget&logoColor=white)](https://docs.microsoft.com/ef/)
[![MS SQL Server](https://img.shields.io/badge/Database-MS%20SQL%20Server-CC292B?logo=microsoftsqlserver&logoColor=white)](https://www.microsoft.com/sql-server)
[![Angular 18 SSR](https://img.shields.io/badge/Frontend-Angular%20SSR-DD0031?logo=angular&logoColor=white)](https://angular.dev/)
[![Quill 2.0.3](https://img.shields.io/badge/Editor-Quill%202.0.3-36C5F0?logo=quill&logoColor=white)](https://quilljs.com/)

A full-stack, SEO-optimized blog platform and CMS built with **.NET 10 Web API**, **Entity Framework Core 10**, **MS SQL Server**, **Angular 18 SSR**, and **Quill Rich Text Editor 2.0.3**.

---

## Features

### Public Reader Experience & SEO
- **Angular SSR** (`@angular/ssr`) with client hydration so crawlers and social previews receive server-rendered HTML, Open Graph tags, Twitter cards, canonical links, and `BlogPosting` JSON-LD structured data.
- **SEO Endpoints**: XML sitemap (`/sitemap.xml` and `/api/sitemap/sitemap.xml`), RSS 2.0 feed (`/rss.xml` and `/api/sitemap/rss.xml`), and `robots.txt` using your configured `Site:FrontendUrl`.
- **Rich Reading Experience**: Dark/light theme toggle, reading progress bar, auto-generated Table of Contents with smooth scrolling, `highlight.js` syntax highlighting, share buttons (Copy Link, X, LinkedIn), and related articles.
- **Discovery**: Category pages (`/category/:slug`), tag filtering by slug, full-text keyword search, sorting (`newest`, `views`, `oldest`), pagination, newsletter subscription, contact form, and moderated reader comments.

### CMS Admin Studio (`/admin`)
- **Dashboard Overview**: Live database-wide metrics (total/published/draft posts, total views across all posts, categories, unread messages, pending comments, newsletter subscribers).
- **Quill 2.0.3 Post Editor**: Rich text editor with direct image upload handler, cover image upload, inline/full-article reader preview modal, raw HTML tab, slug preview, SEO meta fields, featured/publish toggles, and toast validation feedback.
- **Article Management**: Filter by keyword and status (`All`/`Published`/`Draft`), quick publish/unpublish toggle, pagination, new-tab reader preview icon, and confirmation dialogs.
- **Category Manager**: Create/edit/delete categories (returns `409 Conflict` when posts exist in a category).
- **Comment Moderation**: Pending/Approved/All filter, approve/unapprove toggle, and delete.
- **Contact Messages Inbox**: Read/unread tracking and message deletion.
- **Newsletter Admin**: Subscriber list, CSV export, and removal.
- **Author Profile & Security**: Edit full name, bio, avatar (with upload), and change password.

### Security & Hardening
- **JWT Authentication + BCrypt Password Hashing** with configurable expiry (`Jwt:ExpiryHours`) and strict startup secret validation.
- **Draft Protection**: Unpublished posts return `404` publicly and are only accessible to admins.
- **Server-side HTML Sanitization** (`HtmlSanitizer`) strips `<script>`, inline event handlers, and unsafe URLs before storing Quill HTML (paired with Angular template sanitization).
- **Image Upload Validation**: Admin-only uploads enforcing extension allowlist, MIME type check, magic byte verification, and 5 MB max file size.
- **Rate Limiting & Headers**: Fixed-window rate limiters on login and public write endpoints (`429`), security response headers (`nosniff`, `DENY`, `Referrer-Policy`, `Permissions-Policy`), and hidden exception details outside Development.
- **DTO DataAnnotations Validation**, atomic `ExecuteUpdateAsync` view counter, EF Core migrations (`InitialCreate`), and `/health` check endpoint.

---

## Project Structure

```text
d:\Study\Blog\
├── .github/workflows/ci.yml        # GitHub Actions CI (backend build/test + frontend build)
├── .env.example                    # Docker Compose environment template
├── docker-compose.yml              # SQL Server 2022 + .NET 10 API + Angular SSR
├── backend/
│   ├── Blog.slnx                   # .NET Solution file
│   ├── Dockerfile
│   ├── Blog.Core/                  # Entities, DTOs, validation attributes, interfaces
│   ├── Blog.Infrastructure/        # DbContext, Migrations, DbInitializer, Repositories, Services
│   ├── Blog.Api/                   # Controllers, Middleware, Program.cs, appsettings
│   └── Blog.Tests/                 # xUnit repository + WebApplicationFactory integration tests
└── frontend/
    ├── Dockerfile
    ├── server.ts                   # Angular SSR Express server + optional API proxy
    └── src/
        ├── environments/           # environment.ts (dev) & environment.prod.ts (prod)
        └── app/
            ├── core/               # Models, guards, interceptor, services
            ├── shared/             # Navbar, footer, post card, toast, confirm dialog
            ├── pages/              # Home, PostDetail, Search, Contact, Login
            └── admin/              # Dashboard, PostList, PostEditor, Categories, Comments, Messages, Newsletter, Profile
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

In non-Development environments, `Jwt:SecretKey` (min 32 chars) and `ConnectionStrings:DefaultConnection` are **required** at startup.

### 2. Database Migrations & Run API

Migrations run automatically on startup (existing databases created with `EnsureCreatedAsync` are baselined automatically). To apply or add migrations manually:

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

## Automated Tests

```powershell
cd d:\Study\Blog\backend
dotnet test Blog.Tests/Blog.Tests.csproj
```

Tests run against an isolated in-memory SQLite database via `WebApplicationFactory<Program>` and cover sanitization, slug uniqueness, reading time, draft protection, atomic view counts, comment moderation, contact/newsletter validation, dashboard stats, SEO endpoints, and image upload magic-byte checks.

---

## Docker Compose

Copy `.env.example` to `.env`, replace the placeholder secrets, then run:

```powershell
docker compose up --build
```

- **Frontend (SSR + reverse proxy)**: `http://localhost:4000`
- **Backend API**: `http://localhost:5234`
- **SQL Server**: `localhost:1433`

---

## Key REST API Endpoints

| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Service health check | Public |
| `GET` | `/api/posts` | Paged posts (`category`, `tag`, `search`, `sort`, `status`) | Public (drafts/status: Admin) |
| `GET` | `/api/posts/{slug}` | Single post detail + atomic view increment | Public (drafts: Admin) |
| `GET` | `/api/posts/{slug}/related` | Related published posts | Public |
| `GET` | `/api/posts/id/{id}` | Post detail by ID | Admin |
| `POST` / `PUT` / `DELETE` | `/api/posts` | Create / update / delete post | Admin |
| `PATCH` | `/api/posts/{id}/publish` | Quick publish / unpublish toggle | Admin |
| `POST` | `/api/posts/{id}/comments` | Submit comment (pending moderation) | Public (rate-limited) |
| `GET` / `PUT` / `DELETE` | `/api/comments` | List, approve, reject, delete comments | Admin |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/categories` | Manage categories (`409` if non-empty) | Public GET / Admin write |
| `POST` | `/api/uploads/image` | Upload validated image (max 5 MB) | Admin |
| `POST` | `/api/contact` | Submit contact inquiry | Public (rate-limited) |
| `GET` / `PUT` / `DELETE` | `/api/contact` | Manage inquiries | Admin |
| `POST` | `/api/newsletter/subscribe` | Subscribe to newsletter | Public (rate-limited) |
| `GET` / `DELETE` | `/api/newsletter/subscribers` | Manage subscribers | Admin |
| `POST` | `/api/auth/login` | Authenticate & issue JWT | Public (rate-limited) |
| `GET` / `PUT` | `/api/auth/me`, `/profile`, `/change-password` | Account profile & password management | Authenticated |
| `GET` | `/api/dashboard/stats` | Full DB-wide dashboard metrics | Admin |
| `GET` | `/sitemap.xml`, `/rss.xml`, `/robots.txt` | SEO sitemap, RSS feed & robots | Public |

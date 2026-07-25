# ⚡ TechPulse — Modern, Responsive & SEO-Friendly Blog System

[![.NET 10](https://img.shields.io/badge/.NET-10.0-512BD4?logo=dotnet&logoColor=white)](https://dotnet.microsoft.com/)
[![EF Core 10](https://img.shields.io/badge/EF%20Core-10.0-512BD4?logo=nuget&logoColor=white)](https://docs.microsoft.com/ef/)
[![MS SQL Server](https://img.shields.io/badge/Database-MS%20SQL%20Server-CC292B?logo=microsoftsqlserver&logoColor=white)](https://www.microsoft.com/sql-server)
[![Angular 18/19](https://img.shields.io/badge/Frontend-Angular-DD0031?logo=angular&logoColor=white)](https://angular.io/)
[![Quill 2.0.3](https://img.shields.io/badge/Editor-Quill%202.0.3-36C5F0?logo=quill&logoColor=white)](https://quilljs.com/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

An enterprise-grade, full-stack, SEO-optimized blog platform and Content Management System (CMS) engineered with **.NET 10 Web API**, **Entity Framework Core 10**, **MS SQL Server**, **Angular**, and **Quill Rich Text Editor 2.0.3**.

---

## 🌟 Highlights & Key Features

### 🎨 Modern UI/UX & Design System
- **Responsive Layout**: Seamless mobile-first and desktop experience.
- **Glassmorphism & Theme Engine**: Dark/Light mode toggle with persistence in `localStorage`.
- **Micro-Interactions**: Reading progress bar, estimated reading time, category badges, subtle hover cards, and skeletons.

### 🔍 Search Engine Optimization (SEO Engine)
- **Dynamic Meta Tags**: Dynamic `SeoService` updating `<title>`, `<meta name="description">`, Open Graph (`og:title`, `og:image`, `og:description`), Twitter cards, and canonical links on route transition.
- **Automated XML Sitemap**: Exposes a real-time server-rendered XML sitemap at `/api/sitemap/sitemap.xml`.
- **Semantic HTML5 & OpenAPI**: Clean heading hierarchy (`<h1>` - `<h6>`), accessible landmarks, and full OpenAPI Swagger specification.

### 🛠️ Blog Content Management System (CMS Admin Studio)
- **Quill 2.0.3 Integration**: Full WYSIWYG rich text editor supporting headings, code blocks, syntax highlighting, formulas, images, videos, tables, and raw HTML.
- **Full Article Reader Preview Modal**: Preview articles before publishing to verify layout, cover image, and typography.
- **New Tab Reader View**: Quick action icons in the admin article table to launch posts in a new browser tab.
- **Dashboard Analytics**: Metrics for Total Posts, Views, Categories Count, and Reader Inquiries Inbox.
- **Category & Tag Manager**: Dynamic category management with custom icons and color badges.
- **Messages Inbox**: View reader contact form submissions and mark as read.

### 🔒 Security & Architecture
- **Clean Architecture**: Decoupled solution structure (`Blog.Core`, `Blog.Infrastructure`, `Blog.Api`).
- **Authentication**: Secure JWT (JSON Web Token) authentication, BCrypt password hashing, and role-based authorization (`[Authorize(Roles = "Admin")]`).
- **Database Seeding**: Automatic EF Core database creation and seeding of default categories, tags, admin account, and technical posts.

---

## 🏗️ Technology Stack

| Layer | Technology / Library | Description |
| :--- | :--- | :--- |
| **Backend API** | .NET 10 ASP.NET Core | High-performance Web API |
| **ORM** | Entity Framework Core 10 | Object-Relational Mapper |
| **Database** | MS SQL Server | Relational Database Engine |
| **Frontend Framework** | Angular 18/19 | Standalone Components & Signals |
| **Rich Text Editor** | Quill 2.0.3 | WYSIWYG HTML Content Editor |
| **Styling** | Vanilla CSS Tokens | Glassmorphism, Dark/Light Themes |
| **Auth & Security** | JWT & BCrypt.Net | Token-based Authentication & Password Hashing |
| **Documentation** | Swashbuckle OpenAPI | Swagger Interactive API Explorer |

---

## 📁 Repository Structure

```
d:\Study\Blog\
├── backend/
│   ├── Blog.sln                    # .NET Solution File
│   ├── Blog.Core/                  # Domain Entities, Interfaces, DTOs, Enums
│   ├── Blog.Infrastructure/        # EF Core DbContext, MS SQL Migrations, Services, Seed Data
│   └── Blog.Api/                   # REST Controllers, Middleware, Swagger, Program.cs
└── frontend/                       # Angular SPA Application
    ├── src/
    │   ├── app/
    │   │   ├── core/               # Models, Auth Guard, JWT Interceptor, Services (Post, Category, Seo, Theme)
    │   │   ├── shared/             # UI Components (Navbar, Footer, PostCard)
    │   │   ├── pages/              # Public Pages (Home, PostDetail, Search, Contact, Login)
    │   │   └── admin/              # CMS Admin Studio (Dashboard, PostEditor, PostList, Categories, Messages)
    │   ├── index.html              # Google Fonts & Quill 2.0.3 Scripts
    │   └── styles.css              # Global Design Tokens & Glassmorphic Utilities
    ├── angular.json
    └── package.json
```

---

## ⚡ Quick Start & Setup Guide

### Prerequisites
- **.NET 10 SDK**: [Download .NET 10](https://dotnet.microsoft.com/download/dotnet/10.0)
- **Node.js (v20+) & npm**: [Download Node.js](https://nodejs.org/)
- **MS SQL Server**: Local SQL Server, SQL Server Express, or LocalDB instance.

---

### 1. Database & Connection Configuration

The application is configured to connect to **MS SQL Server** using the connection string in `backend/Blog.Api/appsettings.json`:

```json
"ConnectionStrings": {
  "DefaultConnection": "Server=localhost;Database=ModernBlogDb;Trusted_Connection=True;TrustServerCertificate=True;"
}
```

> 💡 **Note**: On the first run, Entity Framework Core will automatically create the `ModernBlogDb` database on your local SQL Server and seed default categories, tags, technical posts, and the default administrator account!

---

### 2. Running the Backend API (.NET 10)

```powershell
cd d:\Study\Blog\backend
dotnet run --project Blog.Api/Blog.Api.csproj
```

- **API Server**: `http://localhost:5234`
- **Swagger Documentation**: `http://localhost:5234/swagger`
- **SEO XML Sitemap**: `http://localhost:5234/api/sitemap/sitemap.xml`

---

### 3. Running the Frontend App (Angular)

```powershell
cd d:\Study\Blog\frontend
npm install
npm start
```

- **Application URL**: `http://localhost:4200`

---

## 🔑 Default Administrator Credentials

For instant testing out of the box, use the pre-seeded Admin account:

- **CMS Login URL**: [http://localhost:4200/login](http://localhost:4200/login)
- **Email**: `admin@blog.com`
- **Password**: `Admin@123456`

---

## 📡 Key REST API Endpoints

| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/posts` | Get paged posts (filter by category, tag, search) | Public |
| `GET` | `/api/posts/{slug}` | Get single post detail by slug | Public |
| `GET` | `/api/posts/featured` | Get featured articles spotlight | Public |
| `POST` | `/api/posts` | Create new article | Admin (`JWT`) |
| `PUT` | `/api/posts/{id}` | Update existing article | Admin (`JWT`) |
| `DELETE` | `/api/posts/{id}` | Delete article | Admin (`JWT`) |
| `POST` | `/api/posts/{id}/comments` | Submit reader comment | Public |
| `GET` | `/api/categories` | Get all blog categories | Public |
| `POST` | `/api/categories` | Add new category | Admin (`JWT`) |
| `POST` | `/api/auth/login` | Authenticate Admin & return JWT token | Public |
| `POST` | `/api/contact` | Submit contact inquiry form | Public |
| `GET` | `/api/sitemap/sitemap.xml` | Render SEO XML Sitemap | Public |

---

## 🛡️ License

Distributed under the MIT License. See `LICENSE` for details.

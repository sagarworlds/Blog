using System.Data.Common;
using Blog.Core.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace Blog.Infrastructure.Data;

public static class DbInitializer
{
    public static async Task SeedAsync(
        BlogDbContext context,
        IConfiguration? configuration = null,
        ILogger? logger = null,
        bool isDevelopment = true,
        bool useMigrations = true)
    {
        if (useMigrations && context.Database.IsRelational() && context.Database.IsSqlServer())
        {
            var migrations = context.Database.GetMigrations().ToList();
            if (migrations.Count > 0)
            {
                await BaselineEnsureCreatedDatabaseIfNeededAsync(context, migrations[0], logger);
                await context.Database.MigrateAsync();
            }
            else
            {
                await context.Database.EnsureCreatedAsync();
            }
        }
        else
        {
            await context.Database.EnsureCreatedAsync();
        }

        if (await context.Users.AnyAsync())
        {
            return; // DB has been seeded
        }

        // 1. Create Default Admin User (configured via environment / User Secrets in production)
        var adminEmail = configuration?["AdminSeed:Email"];
        var adminPassword = configuration?["AdminSeed:Password"];

        if (string.IsNullOrWhiteSpace(adminEmail) || string.IsNullOrWhiteSpace(adminPassword))
        {
            if (!isDevelopment)
            {
                logger?.LogWarning(
                    "AdminSeed:Email or AdminSeed:Password not configured in non-Development environment. Skipping default admin seeding.");
                return;
            }

            adminEmail = string.IsNullOrWhiteSpace(adminEmail) ? "admin@blog.com" : adminEmail;
            adminPassword = string.IsNullOrWhiteSpace(adminPassword) ? "Admin@123456" : adminPassword;
            logger?.LogWarning(
                "Using default development admin credentials ({Email}). Override with AdminSeed:Email / AdminSeed:Password via User Secrets or environment variables.",
                adminEmail);
        }

        var adminUser = new User
        {
            Username = "admin",
            Email = adminEmail.Trim().ToLowerInvariant(),
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(adminPassword),
            Role = "Admin",
            FullName = "Alexander Wright",
            Bio = "Senior Software Architect & Tech Writer specializing in Modern Web Technologies, .NET Core, and Cloud Architecture.",
            AvatarUrl = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
            CreatedAt = DateTime.UtcNow
        };
        context.Users.Add(adminUser);
        await context.SaveChangesAsync();

        // 2. Create Categories
        var categories = new List<Category>
        {
            new Category { Name = "Web Development", Slug = "web-development", Description = "Modern frameworks, CSS tricks, performance, and frontend engineering.", ColorCode = "#6366f1", Icon = "code" },
            new Category { Name = ".NET & C#", Slug = "dotnet-csharp", Description = "Deep dives into .NET 10, Entity Framework Core, performance tuning, and clean architecture.", ColorCode = "#8b5cf6", Icon = "server" },
            new Category { Name = "Architecture & AI", Slug = "architecture-ai", Description = "System design, microservices, AI integration, and modern cloud deployment strategies.", ColorCode = "#ec4899", Icon = "cpu" },
            new Category { Name = "UI/UX & Design", Slug = "ui-ux-design", Description = "Crafting pixel-perfect user experiences, accessibility, animations, and design tokens.", ColorCode = "#10b981", Icon = "layout" }
        };
        context.Categories.AddRange(categories);
        await context.SaveChangesAsync();

        // 3. Create Tags
        var tags = new List<Tag>
        {
            new Tag { Name = "Angular", Slug = "angular" },
            new Tag { Name = ".NET 10", Slug = "dotnet-10" },
            new Tag { Name = "EF Core", Slug = "ef-core" },
            new Tag { Name = "MS SQL", Slug = "ms-sql" },
            new Tag { Name = "SEO", Slug = "seo" },
            new Tag { Name = "TypeScript", Slug = "typescript" },
            new Tag { Name = "Clean Architecture", Slug = "clean-architecture" }
        };
        context.Tags.AddRange(tags);
        await context.SaveChangesAsync();

        // 4. Create Sample Posts
        var posts = new List<Post>
        {
            new Post
            {
                Title = "Building High-Performance Web APIs with .NET 10 & EF Core",
                Slug = "building-high-performance-web-apis-with-dotnet-10-and-ef-core",
                Summary = "Discover how .NET 10 and Entity Framework Core unlock unprecedented speed, memory optimization, and enterprise scalability for modern web applications.",
                Content = @"<p class=""lead"">The release of .NET 10 brings massive performance gains, improved AOT compilation, and enhanced query execution in Entity Framework Core.</p>
<h2>Why .NET 10 is a Game Changer</h2>
<p>Modern applications demand low-latency responses and high concurrency. With .NET 10, ASP.NET Core Web APIs leverage optimized HTTP/3 pipelines, zero-allocation serializers, and compiled EF Core query plans.</p>
<h3>Key Features Covered:</h3>
<ul>
  <li><strong>Compiled Models in EF Core:</strong> Drastically reduce initial startup time by pre-compiling your DbContext entity mappings.</li>
  <li><strong>JSON Serialization Speedups:</strong> System.Text.Json now delivers up to 30% faster serialization with zero overhead.</li>
  <li><strong>Enhanced Rate Limiting & Security:</strong> Built-in dynamic rate limiters prevent DDoS and abusive API traffic out of the box.</li>
</ul>
<p>By pairing clean architecture with repository abstractions, your application remains decoupled, testable, and ready for high-scale deployment.</p>",
                CoverImage = "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80",
                IsPublished = true,
                IsFeatured = true,
                ViewCount = 1420,
                ReadingTimeMinutes = 6,
                MetaTitle = "Building High-Performance Web APIs with .NET 10 & EF Core",
                MetaDescription = "Comprehensive guide on building lightning-fast Web APIs with .NET 10, EF Core, and MS SQL Server clean architecture.",
                CategoryId = categories[1].Id,
                AuthorId = adminUser.Id,
                CreatedAt = DateTime.UtcNow.AddDays(-10),
                PublishedAt = DateTime.UtcNow.AddDays(-10)
            },
            new Post
            {
                Title = "Mastering Angular Signals and Modern Standalone Architecture",
                Slug = "mastering-angular-signals-and-modern-standalone-architecture",
                Summary = "Step into the future of Angular frontend development with reactive Signals, Zone-less change detection, and modular Standalone Components.",
                Content = @"<p class=""lead"">Angular has undergone a revolutionary transformation. With Signals and Standalone architecture, building reactive UIs is cleaner and faster than ever.</p>
<h2>The Signal Advantage</h2>
<p>Signals introduce fine-grained reactivity to Angular applications. Instead of checking the entire component tree when data changes, Angular updates only the exact DOM nodes bound to updated signals.</p>
<pre><code>readonly count = signal(0);
readonly doubleCount = computed(() => this.count() * 2);

increment() {
  this.count.update(c => c + 1);
}</code></pre>
<h3>Benefits of Modern Angular Architecture:</h3>
<ul>
  <li>No Zone.js dependency required for change detection</li>
  <li>Eliminated boilerplate NgModules in favor of clean Standalone imports</li>
  <li>Sub-second hot-reload and optimized bundle sizes</li>
</ul>",
                CoverImage = "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=1200&q=80",
                IsPublished = true,
                IsFeatured = true,
                ViewCount = 980,
                ReadingTimeMinutes = 5,
                MetaTitle = "Mastering Angular Signals and Standalone Architecture",
                MetaDescription = "Learn how Angular Signals and Standalone Components streamline state management and DOM rendering speed.",
                CategoryId = categories[0].Id,
                AuthorId = adminUser.Id,
                CreatedAt = DateTime.UtcNow.AddDays(-5),
                PublishedAt = DateTime.UtcNow.AddDays(-5)
            },
            new Post
            {
                Title = "SEO Optimization Strategies for Modern Single Page Applications",
                Slug = "seo-optimization-strategies-for-modern-single-page-applications",
                Summary = "Learn how to achieve top search engine rankings for SPAs using dynamic Open Graph meta tags, structured schema markup, dynamic sitemaps, and SSR.",
                Content = @"<p class=""lead"">Search engines demand fast, indexable, and rich meta metadata. Here is your blueprint for ranking modern web apps effortlessly.</p>
<h2>Key SEO Pillar Checklists</h2>
<p>Search bots evaluate web pages based on speed, semantic hierarchy, dynamic social share preview tags, and clean sitemaps.</p>
<ul>
  <li><strong>Dynamic Meta Tag Management:</strong> Updating title, description, and canonical tags on route transition.</li>
  <li><strong>Automated XML Sitemaps:</strong> Exposing auto-generated sitemap endpoints to Google Search Console.</li>
  <li><strong>Semantic Web Accessibility:</strong> Utilizing HTML5 standard landmark elements like article, header, nav, and main.</li>
</ul>",
                CoverImage = "https://images.unsplash.com/photo-1432888622747-4eb9a8efeb07?auto=format&fit=crop&w=1200&q=80",
                IsPublished = true,
                IsFeatured = false,
                ViewCount = 640,
                ReadingTimeMinutes = 4,
                MetaTitle = "SEO Optimization Strategies for Modern SPAs",
                MetaDescription = "Actionable SEO tactics for Angular and SPA web applications with dynamic meta tags and sitemaps.",
                CategoryId = categories[2].Id,
                AuthorId = adminUser.Id,
                CreatedAt = DateTime.UtcNow.AddDays(-2),
                PublishedAt = DateTime.UtcNow.AddDays(-2)
            }
        };

        context.Posts.AddRange(posts);
        await context.SaveChangesAsync();

        // 5. Attach Tags to Posts
        var postTags = new List<PostTag>
        {
            new PostTag { PostId = posts[0].Id, TagId = tags[1].Id },
            new PostTag { PostId = posts[0].Id, TagId = tags[2].Id },
            new PostTag { PostId = posts[0].Id, TagId = tags[3].Id },
            new PostTag { PostId = posts[0].Id, TagId = tags[6].Id },

            new PostTag { PostId = posts[1].Id, TagId = tags[0].Id },
            new PostTag { PostId = posts[1].Id, TagId = tags[5].Id },

            new PostTag { PostId = posts[2].Id, TagId = tags[4].Id },
            new PostTag { PostId = posts[2].Id, TagId = tags[0].Id }
        };
        context.PostTags.AddRange(postTags);

        // 6. Add Sample Comments (including one pending moderation example)
        var comments = new List<Comment>
        {
            new Comment { PostId = posts[0].Id, AuthorName = "Sarah Jenkins", AuthorEmail = "sarah@example.com", Content = "Great article! The benchmarks on .NET 10 EF Core compiled queries are super impressive.", CreatedAt = DateTime.UtcNow.AddDays(-8), IsApproved = true },
            new Comment { PostId = posts[0].Id, AuthorName = "Michael Scott", AuthorEmail = "michael@example.com", Content = "Loved the clear explanation of repository patterns with Web API.", CreatedAt = DateTime.UtcNow.AddDays(-7), IsApproved = true },
            new Comment { PostId = posts[1].Id, AuthorName = "David Chen", AuthorEmail = "david@example.com", Content = "Signals changed how I structure my Angular applications completely. Fantastic writeup!", CreatedAt = DateTime.UtcNow.AddDays(-3), IsApproved = true },
            new Comment { PostId = posts[2].Id, AuthorName = "Elena Rostova", AuthorEmail = "elena@example.com", Content = "Adding SSR and JSON-LD made a huge difference for our search impressions. Would love a follow-up guide!", CreatedAt = DateTime.UtcNow.AddHours(-6), IsApproved = false }
        };
        context.Comments.AddRange(comments);

        await context.SaveChangesAsync();
    }

    private static async Task BaselineEnsureCreatedDatabaseIfNeededAsync(
        BlogDbContext context,
        string initialMigrationId,
        ILogger? logger)
    {
        var creator = context.Database.GetService<IRelationalDatabaseCreator>();
        if (!await creator.ExistsAsync() || !await creator.HasTablesAsync())
        {
            return;
        }

        var appliedMigrations = await context.Database.GetAppliedMigrationsAsync();
        if (appliedMigrations.Any())
        {
            return;
        }

        // Database already has tables created by EnsureCreatedAsync() without __EFMigrationsHistory.
        logger?.LogInformation(
            "Detected existing database created without EF migrations history. Baselining {MigrationId} before applying pending migrations.",
            initialMigrationId);

        const string sql = """
            IF OBJECT_ID(N'[__EFMigrationsHistory]') IS NULL
            BEGIN
                CREATE TABLE [__EFMigrationsHistory] (
                    [MigrationId] nvarchar(150) NOT NULL,
                    [ProductVersion] nvarchar(32) NOT NULL,
                    CONSTRAINT [PK___EFMigrationsHistory] PRIMARY KEY ([MigrationId])
                );
            END;

            IF OBJECT_ID(N'[NewsletterSubscribers]') IS NULL
            BEGIN
                CREATE TABLE [NewsletterSubscribers] (
                    [Id] int NOT NULL IDENTITY,
                    [Email] nvarchar(256) NOT NULL,
                    [SubscribedAt] datetime2 NOT NULL,
                    [IsActive] bit NOT NULL,
                    CONSTRAINT [PK_NewsletterSubscribers] PRIMARY KEY ([Id])
                );
                CREATE UNIQUE INDEX [IX_NewsletterSubscribers_Email] ON [NewsletterSubscribers] ([Email]);
            END;

            IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Posts_IsPublished_PublishedAt' AND object_id = OBJECT_ID(N'[Posts]'))
                CREATE INDEX [IX_Posts_IsPublished_PublishedAt] ON [Posts] ([IsPublished], [PublishedAt]);

            IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Posts_IsFeatured_IsPublished' AND object_id = OBJECT_ID(N'[Posts]'))
                CREATE INDEX [IX_Posts_IsFeatured_IsPublished] ON [Posts] ([IsFeatured], [IsPublished]);
            """;
        await context.Database.ExecuteSqlRawAsync(sql);

        var efVersion = typeof(DbContext).Assembly.GetName().Version?.ToString(3) ?? "10.0.0";
        await context.Database.ExecuteSqlInterpolatedAsync(
            $"IF NOT EXISTS (SELECT 1 FROM [__EFMigrationsHistory] WHERE [MigrationId] = {initialMigrationId}) INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion]) VALUES ({initialMigrationId}, {efVersion});");
    }
}

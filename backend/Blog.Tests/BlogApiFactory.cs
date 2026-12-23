using System.Collections.Concurrent;
using Blog.Core.Interfaces;
using Blog.Infrastructure.Data;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace Blog.Tests;

public record SentEmail(string To, string Subject, string HtmlBody);

public class RecordingEmailService : IEmailService
{
    public ConcurrentBag<SentEmail> SentEmails { get; } = new();

    public Task SendEmailAsync(string toEmail, string subject, string htmlBody, CancellationToken cancellationToken = default)
    {
        SentEmails.Add(new SentEmail(toEmail, subject, htmlBody));
        return Task.CompletedTask;
    }
}

public class BlogApiFactory : WebApplicationFactory<Program>
{
    public const string AdminEmail = "admin@test.com";
    public const string AdminPassword = "TestAdminPassword!2026";
    public const string FrontendUrl = "https://blog.example.com";

    private readonly SqliteConnection _connection;
    public RecordingEmailService EmailRecorder { get; } = new();

    public BlogApiFactory()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("Jwt:SecretKey", "TestSecretKey_ForAutomatedIntegrationTests_Min32Chars!");
        builder.UseSetting("Jwt:Issuer", "BlogApiTest");
        builder.UseSetting("Jwt:Audience", "BlogClientTest");
        builder.UseSetting("Site:FrontendUrl", FrontendUrl);
        builder.UseSetting("AdminSeed:Email", AdminEmail);
        builder.UseSetting("AdminSeed:Password", AdminPassword);
        builder.UseSetting("Email:AdminNotificationTo", "ops@test.com");

        builder.ConfigureServices(services =>
        {
            services.RemoveAll<IEmailService>();
            services.AddSingleton<IEmailService>(EmailRecorder);

            services.AddDbContext<BlogDbContext>(options =>
                options.UseSqlite(_connection));

            var sp = services.BuildServiceProvider();
            using var scope = sp.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<BlogDbContext>();
            var cfg = scope.ServiceProvider.GetRequiredService<IConfiguration>();
            DbInitializer.SeedAsync(db, cfg, isDevelopment: true, useMigrations: false).GetAwaiter().GetResult();
        });
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (disposing)
        {
            _connection.Dispose();
        }
    }
}

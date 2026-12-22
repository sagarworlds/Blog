using Blog.Infrastructure.Data;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Blog.Tests;

public class BlogApiFactory : WebApplicationFactory<Program>
{
    public const string AdminEmail = "admin@test.com";
    public const string AdminPassword = "TestAdminPassword!2026";
    public const string FrontendUrl = "https://blog.example.com";

    private readonly SqliteConnection _connection;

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

        builder.ConfigureServices(services =>
        {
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

using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Blog.Core.DTOs;
using Xunit;

namespace Blog.Tests;

public class BlogApiIntegrationTests : IClassFixture<BlogApiFactory>
{
    private readonly HttpClient _client;

    public BlogApiIntegrationTests(BlogApiFactory factory)
    {
        _client = factory.CreateClient();
    }

    private async Task<string> LoginAsAdminAsync()
    {
        var response = await _client.PostAsJsonAsync("/api/auth/login", new LoginDto
        {
            Email = BlogApiFactory.AdminEmail,
            Password = BlogApiFactory.AdminPassword
        });
        response.EnsureSuccessStatusCode();
        var auth = await response.Content.ReadFromJsonAsync<AuthResponseDto>();
        Assert.NotNull(auth);
        return auth.Token;
    }

    private HttpRequestMessage Authorized(HttpMethod method, string url, string token, object? body = null)
    {
        var req = new HttpRequestMessage(method, url);
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        if (body != null)
        {
            req.Content = JsonContent.Create(body);
        }
        return req;
    }

    [Fact]
    public async Task HealthEndpoint_ReturnsOk_WithSecurityHeaders()
    {
        var res = await _client.GetAsync("/health");
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        Assert.Equal("nosniff", res.Headers.GetValues("X-Content-Type-Options").Single());
        Assert.Equal("DENY", res.Headers.GetValues("X-Frame-Options").Single());
    }

    [Fact]
    public async Task AdminEndpoints_RequireAuthentication()
    {
        Assert.Equal(HttpStatusCode.Unauthorized, (await _client.GetAsync("/api/dashboard/stats")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await _client.GetAsync("/api/comments")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await _client.GetAsync("/api/newsletter/subscribers")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await _client.GetAsync("/api/posts/id/1")).StatusCode);
    }

    [Fact]
    public async Task DraftPost_IsHiddenFromPublic_AndVisibleToAdmin()
    {
        var token = await LoginAsAdminAsync();

        var createRes = await _client.SendAsync(Authorized(HttpMethod.Post, "/api/posts", token, new CreatePostDto
        {
            Title = "Secret Draft Article",
            Summary = "This article must stay hidden until published.",
            Content = "<p>Confidential draft body with <script>alert(1)</script></p>",
            CoverImage = "https://example.com/draft.jpg",
            CategoryId = 1,
            IsPublished = false,
            Tags = new List<string> { "DraftTag" }
        }));
        Assert.Equal(HttpStatusCode.Created, createRes.StatusCode);
        var created = await createRes.Content.ReadFromJsonAsync<PostDto>();
        Assert.NotNull(created);
        Assert.DoesNotContain("<script", created.Content, StringComparison.OrdinalIgnoreCase);

        // Public access blocked
        Assert.Equal(HttpStatusCode.NotFound, (await _client.GetAsync($"/api/posts/{created.Slug}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _client.GetAsync($"/api/posts/{created.Slug}/related")).StatusCode);

        // Admin access allowed
        var adminRes = await _client.SendAsync(Authorized(HttpMethod.Get, $"/api/posts/{created.Slug}", token));
        Assert.Equal(HttpStatusCode.OK, adminRes.StatusCode);

        // Publish toggle works
        var publishRes = await _client.SendAsync(Authorized(HttpMethod.Patch, $"/api/posts/{created.Id}/publish", token, new TogglePublishDto { IsPublished = true }));
        Assert.Equal(HttpStatusCode.OK, publishRes.StatusCode);

        // Public can now read and view count increments
        var public1 = await _client.GetFromJsonAsync<PostDto>($"/api/posts/{created.Slug}");
        var public2 = await _client.GetFromJsonAsync<PostDto>($"/api/posts/{created.Slug}");
        Assert.NotNull(public1);
        Assert.NotNull(public2);
        Assert.Equal(public1.ViewCount + 1, public2.ViewCount);

        // Cleanup
        await _client.SendAsync(Authorized(HttpMethod.Delete, $"/api/posts/{created.Id}", token));
    }

    [Fact]
    public async Task Comments_DefaultToPending_AndRequireAdminApproval()
    {
        var token = await LoginAsAdminAsync();
        var list = await _client.GetFromJsonAsync<PagedResult<PostListDto>>("/api/posts?page=1&pageSize=1");
        var post = list!.Items.First();

        var createRes = await _client.PostAsJsonAsync($"/api/posts/{post.Id}/comments", new CreateCommentDto
        {
            PostId = post.Id,
            AuthorName = "Integration Reader",
            AuthorEmail = "reader@example.com",
            Content = "Pending moderation comment!"
        });
        Assert.Equal(HttpStatusCode.Created, createRes.StatusCode);
        var comment = await createRes.Content.ReadFromJsonAsync<CommentDto>();
        Assert.NotNull(comment);
        Assert.False(comment.IsApproved);

        // Hidden from public post detail
        var detailBefore = await _client.GetFromJsonAsync<PostDto>($"/api/posts/{post.Slug}");
        Assert.DoesNotContain(detailBefore!.Comments, c => c.Id == comment.Id);

        // Approve as admin
        var approveRes = await _client.SendAsync(Authorized(HttpMethod.Put, $"/api/comments/{comment.Id}/approve", token));
        Assert.Equal(HttpStatusCode.OK, approveRes.StatusCode);

        var detailAfter = await _client.GetFromJsonAsync<PostDto>($"/api/posts/{post.Slug}");
        Assert.Contains(detailAfter!.Comments, c => c.Id == comment.Id);

        // Delete comment
        var delRes = await _client.SendAsync(Authorized(HttpMethod.Delete, $"/api/comments/{comment.Id}", token));
        Assert.Equal(HttpStatusCode.NoContent, delRes.StatusCode);
    }

    [Fact]
    public async Task Newsletter_SubscribeIsIdempotent_AndContactValidatesInput()
    {
        var sub1 = await _client.PostAsJsonAsync("/api/newsletter/subscribe", new NewsletterSubscribeDto { Email = "dev@example.com" });
        sub1.EnsureSuccessStatusCode();
        var res1 = await sub1.Content.ReadFromJsonAsync<NewsletterSubscribeResultDto>();
        Assert.False(res1!.AlreadySubscribed);

        var sub2 = await _client.PostAsJsonAsync("/api/newsletter/subscribe", new NewsletterSubscribeDto { Email = "DEV@example.com" });
        var res2 = await sub2.Content.ReadFromJsonAsync<NewsletterSubscribeResultDto>();
        Assert.True(res2!.AlreadySubscribed);

        var badContact = await _client.PostAsJsonAsync("/api/contact", new ContactFormDto { Name = "A", Email = "invalid", Subject = "Hi", Message = "short" });
        Assert.Equal(HttpStatusCode.BadRequest, badContact.StatusCode);

        var goodContact = await _client.PostAsJsonAsync("/api/contact", new ContactFormDto
        {
            Name = "Jane Dev",
            Email = "jane@example.com",
            Subject = "Article Proposal",
            Message = "I would love to contribute an article on .NET 10."
        });
        Assert.Equal(HttpStatusCode.Created, goodContact.StatusCode);
        var saved = await goodContact.Content.ReadFromJsonAsync<ContactMessageDto>();

        var token = await LoginAsAdminAsync();
        Assert.Equal(HttpStatusCode.NoContent, (await _client.SendAsync(Authorized(HttpMethod.Delete, $"/api/contact/{saved!.Id}", token))).StatusCode);
    }

    [Fact]
    public async Task SeoEndpoints_UseConfiguredFrontendUrl()
    {
        var sitemap = await _client.GetStringAsync("/sitemap.xml");
        Assert.Contains($"{BlogApiFactory.FrontendUrl}/", sitemap);
        Assert.DoesNotContain("localhost:5234", sitemap);

        var rss = await _client.GetStringAsync("/rss.xml");
        Assert.Contains("<rss version=\"2.0\">", rss);
        Assert.Contains($"{BlogApiFactory.FrontendUrl}/post/", rss);

        var robots = await _client.GetStringAsync("/robots.txt");
        Assert.Contains($"Sitemap: {BlogApiFactory.FrontendUrl}/sitemap.xml", robots);
    }

    [Fact]
    public async Task DashboardStats_ReturnsFullTotals()
    {
        var token = await LoginAsAdminAsync();
        var res = await _client.SendAsync(Authorized(HttpMethod.Get, "/api/dashboard/stats", token));
        res.EnsureSuccessStatusCode();
        var stats = await res.Content.ReadFromJsonAsync<DashboardStatsDto>();
        Assert.NotNull(stats);
        Assert.True(stats.TotalPosts >= 3);
        Assert.True(stats.TotalViews >= 3040);
        Assert.True(stats.PendingComments >= 1);
    }

    [Fact]
    public async Task UploadImage_ValidatesMagicBytes_AndAcceptsValidPng()
    {
        var token = await LoginAsAdminAsync();

        // Reject spoofed PNG
        using var badContent = new MultipartFormDataContent();
        var fakeBytes = new ByteArrayContent(System.Text.Encoding.UTF8.GetBytes("not an image"));
        fakeBytes.Headers.ContentType = new MediaTypeHeaderValue("image/png");
        badContent.Add(fakeBytes, "file", "fake.png");
        var badReq = new HttpRequestMessage(HttpMethod.Post, "/api/uploads/image") { Content = badContent };
        badReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        Assert.Equal(HttpStatusCode.BadRequest, (await _client.SendAsync(badReq)).StatusCode);

        // Accept real PNG header bytes (1x1 transparent PNG)
        byte[] validPng = Convert.FromBase64String(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==");
        using var goodContent = new MultipartFormDataContent();
        var pngContent = new ByteArrayContent(validPng);
        pngContent.Headers.ContentType = new MediaTypeHeaderValue("image/png");
        goodContent.Add(pngContent, "file", "pixel.png");
        var goodReq = new HttpRequestMessage(HttpMethod.Post, "/api/uploads/image") { Content = goodContent };
        goodReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);

        var okRes = await _client.SendAsync(goodReq);
        Assert.Equal(HttpStatusCode.OK, okRes.StatusCode);
        var upload = await okRes.Content.ReadFromJsonAsync<UploadResultDto>();
        Assert.NotNull(upload);
        Assert.StartsWith("/uploads/", upload.Url);

        // Clean up uploaded test file from disk
        var path = Path.Combine(AppContext.BaseDirectory, "wwwroot", "uploads", upload.FileName);
        if (File.Exists(path)) File.Delete(path);
    }
}

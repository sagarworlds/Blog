using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.RegularExpressions;
using Blog.Core.DTOs;
using Blog.Core.Entities;
using Xunit;

namespace Blog.Tests;

public class BlogApiIntegrationTests : IClassFixture<BlogApiFactory>
{
    private readonly BlogApiFactory _factory;
    private readonly HttpClient _client;

    public BlogApiIntegrationTests(BlogApiFactory factory)
    {
        _factory = factory;
        _client = factory.CreateClient();
    }

    private async Task<AuthResponseDto> LoginAsync(string email, string password)
    {
        var response = await _client.PostAsJsonAsync("/api/auth/login", new LoginDto
        {
            Email = email,
            Password = password
        });
        response.EnsureSuccessStatusCode();
        var auth = await response.Content.ReadFromJsonAsync<AuthResponseDto>();
        Assert.NotNull(auth);
        return auth;
    }

    private async Task<string> LoginAsAdminAsync() => (await LoginAsync(BlogApiFactory.AdminEmail, BlogApiFactory.AdminPassword)).Token;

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
        Assert.Equal(HttpStatusCode.Unauthorized, (await _client.GetAsync("/api/users")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await _client.GetAsync("/api/posts/id/1")).StatusCode);
    }

    [Fact]
    public async Task RefreshToken_Rotates_AndLogoutRevokes()
    {
        var auth = await LoginAsync(BlogApiFactory.AdminEmail, BlogApiFactory.AdminPassword);
        Assert.False(string.IsNullOrWhiteSpace(auth.RefreshToken));

        // Rotate refresh token
        var refreshRes = await _client.PostAsJsonAsync("/api/auth/refresh", new RefreshTokenRequestDto
        {
            RefreshToken = auth.RefreshToken
        });
        Assert.Equal(HttpStatusCode.OK, refreshRes.StatusCode);
        var rotated = await refreshRes.Content.ReadFromJsonAsync<AuthResponseDto>();
        Assert.NotNull(rotated);
        Assert.NotEqual(auth.RefreshToken, rotated.RefreshToken);

        // Old refresh token is rejected
        var replayRes = await _client.PostAsJsonAsync("/api/auth/refresh", new RefreshTokenRequestDto
        {
            RefreshToken = auth.RefreshToken
        });
        Assert.Equal(HttpStatusCode.Unauthorized, replayRes.StatusCode);

        // Server-side logout revokes the active refresh token
        var logoutRes = await _client.PostAsJsonAsync("/api/auth/logout", new LogoutRequestDto
        {
            RefreshToken = rotated.RefreshToken
        });
        Assert.Equal(HttpStatusCode.OK, logoutRes.StatusCode);

        var afterLogout = await _client.PostAsJsonAsync("/api/auth/refresh", new RefreshTokenRequestDto
        {
            RefreshToken = rotated.RefreshToken
        });
        Assert.Equal(HttpStatusCode.Unauthorized, afterLogout.StatusCode);
    }

    [Fact]
    public async Task PasswordResetFlow_SendsEmail_ResetsPassword_AndInvalidatesToken()
    {
        var adminToken = await LoginAsAdminAsync();
        var userEmail = "resetuser@test.com";

        var createUserRes = await _client.SendAsync(Authorized(HttpMethod.Post, "/api/users", adminToken, new CreateUserDto
        {
            Username = "resetuser",
            Email = userEmail,
            FullName = "Reset Test User",
            Password = "OldPassword!123",
            Role = AppRoles.Author
        }));
        Assert.Equal(HttpStatusCode.Created, createUserRes.StatusCode);

        var forgotRes = await _client.PostAsJsonAsync("/api/auth/forgot-password", new ForgotPasswordDto { Email = userEmail });
        Assert.Equal(HttpStatusCode.OK, forgotRes.StatusCode);

        var email = _factory.EmailRecorder.SentEmails.LastOrDefault(e => e.To == userEmail);
        Assert.NotNull(email);
        var match = Regex.Match(email.HtmlBody, @"token=([^""&]+)");
        Assert.True(match.Success);
        var rawToken = Uri.UnescapeDataString(match.Groups[1].Value);

        var resetRes = await _client.PostAsJsonAsync("/api/auth/reset-password", new ResetPasswordDto
        {
            Token = rawToken,
            NewPassword = "NewStrongPassword!456"
        });
        Assert.Equal(HttpStatusCode.OK, resetRes.StatusCode);

        // Token cannot be reused
        var reuseRes = await _client.PostAsJsonAsync("/api/auth/reset-password", new ResetPasswordDto
        {
            Token = rawToken,
            NewPassword = "AnotherPassword!789"
        });
        Assert.Equal(HttpStatusCode.BadRequest, reuseRes.StatusCode);

        // Can log in with new password
        var newLogin = await LoginAsync(userEmail, "NewStrongPassword!456");
        Assert.Equal(AppRoles.Author, newLogin.Role);
    }

    [Fact]
    public async Task MultiAuthorRbac_AuthorCanManageOwnPosts_CannotTouchOthersOrAdminRoutes()
    {
        var adminToken = await LoginAsAdminAsync();
        var authorEmail = "author1@test.com";
        await _client.SendAsync(Authorized(HttpMethod.Post, "/api/users", adminToken, new CreateUserDto
        {
            Username = "author1",
            Email = authorEmail,
            FullName = "Author One",
            Password = "AuthorPassword!123",
            Role = AppRoles.Author
        }));

        var authorToken = (await LoginAsync(authorEmail, "AuthorPassword!123")).Token;

        // Author cannot access admin-only endpoints
        Assert.Equal(HttpStatusCode.Forbidden, (await _client.SendAsync(Authorized(HttpMethod.Get, "/api/users", authorToken))).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await _client.SendAsync(Authorized(HttpMethod.Get, "/api/comments", authorToken))).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await _client.SendAsync(Authorized(HttpMethod.Get, "/api/dashboard/stats", authorToken))).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await _client.SendAsync(Authorized(HttpMethod.Get, "/api/newsletter/subscribers", authorToken))).StatusCode);

        // Author cannot edit or delete admin's post #1
        Assert.Equal(HttpStatusCode.Forbidden, (await _client.SendAsync(Authorized(HttpMethod.Get, "/api/posts/id/1", authorToken))).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await _client.SendAsync(Authorized(HttpMethod.Delete, "/api/posts/1", authorToken))).StatusCode);

        // Author CAN create, update (producing revision), restore revision, and delete their own post
        var createRes = await _client.SendAsync(Authorized(HttpMethod.Post, "/api/posts", authorToken, new CreatePostDto
        {
            Title = "Author Original Title",
            Summary = "Author post summary for RBAC and revision test.",
            Content = "<p>Version one content.</p>",
            CoverImage = "https://example.com/author.jpg",
            CategoryId = 1,
            IsPublished = true
        }));
        Assert.Equal(HttpStatusCode.Created, createRes.StatusCode);
        var created = await createRes.Content.ReadFromJsonAsync<PostDto>();
        Assert.NotNull(created);

        var updateRes = await _client.SendAsync(Authorized(HttpMethod.Put, $"/api/posts/{created.Id}", authorToken, new UpdatePostDto
        {
            Id = created.Id,
            Title = "Author Updated Title",
            Summary = "Author post summary updated for revision test.",
            Content = "<p>Version two content.</p>",
            CoverImage = "https://example.com/author.jpg",
            CategoryId = 1,
            IsPublished = true,
            ChangeNote = "Updated title and body"
        }));
        Assert.Equal(HttpStatusCode.OK, updateRes.StatusCode);

        var revisions = await (await _client.SendAsync(Authorized(HttpMethod.Get, $"/api/posts/{created.Id}/revisions", authorToken)))
            .Content.ReadFromJsonAsync<List<PostRevisionDto>>();
        Assert.NotNull(revisions);
        Assert.Single(revisions);
        Assert.Equal("Author Original Title", revisions[0].Title);

        var restoreRes = await _client.SendAsync(Authorized(HttpMethod.Post, $"/api/posts/{created.Id}/revisions/{revisions[0].Id}/restore", authorToken));
        Assert.Equal(HttpStatusCode.OK, restoreRes.StatusCode);
        var restored = await restoreRes.Content.ReadFromJsonAsync<PostDto>();
        Assert.Equal("Author Original Title", restored!.Title);

        Assert.Equal(HttpStatusCode.NoContent, (await _client.SendAsync(Authorized(HttpMethod.Delete, $"/api/posts/{created.Id}", authorToken))).StatusCode);
    }

    [Fact]
    public async Task DraftAndScheduledPosts_AreHiddenFromPublic_AndVisibleToAdmin()
    {
        var token = await LoginAsAdminAsync();

        // Draft post
        var draftRes = await _client.SendAsync(Authorized(HttpMethod.Post, "/api/posts", token, new CreatePostDto
        {
            Title = "Secret Draft Article",
            Summary = "This article must stay hidden until published.",
            Content = "<p>Confidential draft body with <script>alert(1)</script></p>",
            CoverImage = "https://example.com/draft.jpg",
            CategoryId = 1,
            IsPublished = false,
            Tags = new List<string> { "DraftTag" }
        }));
        Assert.Equal(HttpStatusCode.Created, draftRes.StatusCode);
        var draft = await draftRes.Content.ReadFromJsonAsync<PostDto>();
        Assert.NotNull(draft);
        Assert.DoesNotContain("<script", draft.Content, StringComparison.OrdinalIgnoreCase);

        Assert.Equal(HttpStatusCode.NotFound, (await _client.GetAsync($"/api/posts/{draft.Slug}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _client.GetAsync($"/api/posts/{draft.Slug}/related")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await _client.SendAsync(Authorized(HttpMethod.Get, $"/api/posts/{draft.Slug}", token))).StatusCode);

        // Scheduled post (future UTC PublishedAt)
        var schedRes = await _client.SendAsync(Authorized(HttpMethod.Post, "/api/posts", token, new CreatePostDto
        {
            Title = "Future Scheduled Article",
            Summary = "Scheduled to publish tomorrow so public must not see it.",
            Content = "<p>Future post content.</p>",
            CoverImage = "https://example.com/future.jpg",
            CategoryId = 1,
            IsPublished = true,
            PublishedAt = DateTime.UtcNow.AddDays(1)
        }));
        var scheduled = await schedRes.Content.ReadFromJsonAsync<PostDto>();
        Assert.True(scheduled!.IsScheduled);
        Assert.Equal(HttpStatusCode.NotFound, (await _client.GetAsync($"/api/posts/{scheduled.Slug}")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await _client.SendAsync(Authorized(HttpMethod.Get, $"/api/posts/{scheduled.Slug}", token))).StatusCode);

        // Publish draft now and verify atomic view count increment
        await _client.SendAsync(Authorized(HttpMethod.Patch, $"/api/posts/{draft.Id}/publish", token, new TogglePublishDto { IsPublished = true }));
        var public1 = await _client.GetFromJsonAsync<PostDto>($"/api/posts/{draft.Slug}");
        var public2 = await _client.GetFromJsonAsync<PostDto>($"/api/posts/{draft.Slug}");
        Assert.Equal(public1!.ViewCount + 1, public2!.ViewCount);

        await _client.SendAsync(Authorized(HttpMethod.Delete, $"/api/posts/{draft.Id}", token));
        await _client.SendAsync(Authorized(HttpMethod.Delete, $"/api/posts/{scheduled.Id}", token));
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
        Assert.False(comment!.IsApproved);

        var detailBefore = await _client.GetFromJsonAsync<PostDto>($"/api/posts/{post.Slug}");
        Assert.DoesNotContain(detailBefore!.Comments, c => c.Id == comment.Id);

        Assert.Equal(HttpStatusCode.OK, (await _client.SendAsync(Authorized(HttpMethod.Put, $"/api/comments/{comment.Id}/approve", token))).StatusCode);
        var detailAfter = await _client.GetFromJsonAsync<PostDto>($"/api/posts/{post.Slug}");
        Assert.Contains(detailAfter!.Comments, c => c.Id == comment.Id);

        Assert.Equal(HttpStatusCode.NoContent, (await _client.SendAsync(Authorized(HttpMethod.Delete, $"/api/comments/{comment.Id}", token))).StatusCode);
    }

    [Fact]
    public async Task Newsletter_AndContact_SendEmails_AndValidateInput()
    {
        var sub1 = await _client.PostAsJsonAsync("/api/newsletter/subscribe", new NewsletterSubscribeDto { Email = "dev@example.com" });
        sub1.EnsureSuccessStatusCode();
        Assert.False((await sub1.Content.ReadFromJsonAsync<NewsletterSubscribeResultDto>())!.AlreadySubscribed);
        Assert.Contains(_factory.EmailRecorder.SentEmails, e => e.To == "dev@example.com" && e.Subject.Contains("Welcome"));

        var sub2 = await _client.PostAsJsonAsync("/api/newsletter/subscribe", new NewsletterSubscribeDto { Email = "DEV@example.com" });
        Assert.True((await sub2.Content.ReadFromJsonAsync<NewsletterSubscribeResultDto>())!.AlreadySubscribed);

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
        Assert.Contains(_factory.EmailRecorder.SentEmails, e => e.To == "ops@test.com" && e.Subject.Contains("Article Proposal"));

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
        Assert.True(stats.UsersCount >= 1);
    }

    [Fact]
    public async Task UploadImage_ValidatesMagicBytes_AndAcceptsValidPng()
    {
        var token = await LoginAsAdminAsync();

        using var badContent = new MultipartFormDataContent();
        var fakeBytes = new ByteArrayContent(System.Text.Encoding.UTF8.GetBytes("not an image"));
        fakeBytes.Headers.ContentType = new MediaTypeHeaderValue("image/png");
        badContent.Add(fakeBytes, "file", "fake.png");
        var badReq = new HttpRequestMessage(HttpMethod.Post, "/api/uploads/image") { Content = badContent };
        badReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        Assert.Equal(HttpStatusCode.BadRequest, (await _client.SendAsync(badReq)).StatusCode);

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

        var path = Path.Combine(AppContext.BaseDirectory, "wwwroot", "uploads", upload.FileName);
        if (File.Exists(path)) File.Delete(path);
    }
}

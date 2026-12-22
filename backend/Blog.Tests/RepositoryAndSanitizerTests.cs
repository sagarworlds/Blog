using Blog.Core.DTOs;
using Blog.Core.Interfaces;
using Blog.Infrastructure.Data;
using Blog.Infrastructure.Repositories;
using Blog.Infrastructure.Services;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace Blog.Tests;

public class RepositoryAndSanitizerTests : IDisposable
{
    private readonly SqliteConnection _connection;
    private readonly BlogDbContext _context;
    private readonly HtmlSanitizerService _sanitizer;
    private readonly PostRepository _postRepository;
    private readonly CategoryRepository _categoryRepository;

    public RepositoryAndSanitizerTests()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();

        var options = new DbContextOptionsBuilder<BlogDbContext>()
            .UseSqlite(_connection)
            .Options;

        _context = new BlogDbContext(options);
        _sanitizer = new HtmlSanitizerService();
        _postRepository = new PostRepository(_context, _sanitizer);
        _categoryRepository = new CategoryRepository(_context);

        DbInitializer.SeedAsync(_context, isDevelopment: true, useMigrations: false).GetAwaiter().GetResult();
    }

    [Fact]
    public void Sanitizer_RemovesScriptAndEventHandlers_PreservesSafeQuillMarkup()
    {
        var dirty = """
            <h2>Heading</h2>
            <p class="lead">Hello <strong>world</strong></p>
            <script>alert('xss')</script>
            <img src="https://example.com/a.png" onerror="alert(1)" alt="pic">
            <a href="javascript:alert(2)">Bad Link</a>
            <a href="https://example.com" target="_blank">Good Link</a>
            <pre><code>var x = 1;</code></pre>
            """;

        var clean = _sanitizer.Sanitize(dirty);

        Assert.DoesNotContain("<script", clean, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("onerror", clean, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("javascript:", clean, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("<h2>Heading</h2>", clean);
        Assert.Contains("<strong>world</strong>", clean);
        Assert.Contains("https://example.com", clean);
        Assert.Contains("<code>var x = 1;</code>", clean);
    }

    [Fact]
    public async Task CreatePost_DuplicateTitles_GeneratesUniqueSlugs()
    {
        var categories = await _categoryRepository.GetAllCategoriesAsync();
        var catId = categories.First().Id;

        var p1 = await _postRepository.CreatePostAsync(new CreatePostDto
        {
            Title = "Duplicate Title Test",
            Summary = "This is a test summary for the first post.",
            Content = "<p>First content body here.</p>",
            CoverImage = "https://example.com/1.jpg",
            CategoryId = catId,
            IsPublished = true,
            Tags = new List<string> { "Testing", "EF Core" }
        }, authorId: 1);

        var p2 = await _postRepository.CreatePostAsync(new CreatePostDto
        {
            Title = "Duplicate Title Test",
            Summary = "This is a test summary for the second post.",
            Content = "<p>Second content body here.</p>",
            CoverImage = "https://example.com/2.jpg",
            CategoryId = catId,
            IsPublished = true
        }, authorId: 1);

        Assert.Equal("duplicate-title-test", p1.Slug);
        Assert.Equal("duplicate-title-test-2", p2.Slug);
    }

    [Fact]
    public async Task CreatePost_ReadingTime_IgnoresHtmlTags()
    {
        var categories = await _categoryRepository.GetAllCategoriesAsync();
        var catId = categories.First().Id;

        // Many HTML attributes, only a handful of words
        var content = string.Join("", Enumerable.Repeat("<span class=\"very-long-class-name\"><strong>hi</strong></span> ", 10));
        var post = await _postRepository.CreatePostAsync(new CreatePostDto
        {
            Title = "Short Text With Heavy Markup",
            Summary = "Verifies reading time strips HTML markup before counting.",
            Content = content,
            CoverImage = "https://example.com/img.png",
            CategoryId = catId,
            IsPublished = true
        }, authorId: 1);

        Assert.Equal(1, post.ReadingTimeMinutes);
    }

    [Fact]
    public async Task DeleteCategory_WithExistingPosts_ReturnsHasPosts()
    {
        var categories = (await _categoryRepository.GetAllCategoriesAsync()).ToList();
        var nonEmpty = categories.First(c => c.PostCount > 0);

        var result = await _categoryRepository.DeleteCategoryAsync(nonEmpty.Id);

        Assert.Equal(DeleteCategoryResult.HasPosts, result);
    }

    [Fact]
    public async Task IncrementViewCount_IncrementsAtomically()
    {
        var first = (await _postRepository.GetPostsAsync(1, 1)).Items.First();
        await _postRepository.IncrementViewCountAsync(first.Id);

        var after = await _postRepository.GetPostByIdAsync(first.Id);
        Assert.NotNull(after);
        Assert.Equal(first.ViewCount + 1, after.ViewCount);
    }

    public void Dispose()
    {
        _context.Dispose();
        _connection.Dispose();
    }
}

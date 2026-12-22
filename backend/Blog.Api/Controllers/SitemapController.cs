using System.Text;
using System.Xml;
using Blog.Core.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace Blog.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SitemapController : ControllerBase
{
    private readonly IPostRepository _postRepository;
    private readonly ICategoryRepository _categoryRepository;
    private readonly IConfiguration _configuration;
    private readonly IHtmlSanitizerService _sanitizer;

    public SitemapController(
        IPostRepository postRepository,
        ICategoryRepository categoryRepository,
        IConfiguration configuration,
        IHtmlSanitizerService sanitizer)
    {
        _postRepository = postRepository;
        _categoryRepository = categoryRepository;
        _configuration = configuration;
        _sanitizer = sanitizer;
    }

    [HttpGet("sitemap.xml")]
    [HttpGet("/sitemap.xml")]
    [Produces("application/xml")]
    [ResponseCache(Duration = 300)]
    public async Task<IActionResult> GetSitemap()
    {
        var baseUrl = GetFrontendBaseUrl();
        var posts = await _postRepository.GetPostsAsync(1, 1000, includeDrafts: false);
        var categories = await _categoryRepository.GetAllCategoriesAsync();

        var xmlSettings = new XmlWriterSettings
        {
            Encoding = Encoding.UTF8,
            Indent = true
        };

        using var memoryStream = new MemoryStream();
        using (var writer = XmlWriter.Create(memoryStream, xmlSettings))
        {
            writer.WriteStartDocument();
            writer.WriteStartElement("urlset", "http://www.sitemaps.org/schemas/sitemap/0.9");

            AddUrl(writer, $"{baseUrl}/", DateTime.UtcNow, "daily", "1.0");
            AddUrl(writer, $"{baseUrl}/contact", DateTime.UtcNow, "monthly", "0.5");

            foreach (var cat in categories)
            {
                AddUrl(writer, $"{baseUrl}/category/{cat.Slug}", DateTime.UtcNow, "weekly", "0.8");
            }

            foreach (var post in posts.Items)
            {
                var lastMod = post.PublishedAt ?? post.CreatedAt;
                AddUrl(writer, $"{baseUrl}/post/{post.Slug}", lastMod, "monthly", "0.9");
            }

            writer.WriteEndElement();
            writer.WriteEndDocument();
        }

        return File(memoryStream.ToArray(), "application/xml; charset=utf-8");
    }

    [HttpGet("rss.xml")]
    [HttpGet("/rss.xml")]
    [Produces("application/rss+xml")]
    [ResponseCache(Duration = 300)]
    public async Task<IActionResult> GetRssFeed()
    {
        var baseUrl = GetFrontendBaseUrl();
        var siteTitle = _configuration["Site:Name"] ?? "TechPulse";
        var siteDescription = _configuration["Site:Description"] ??
                              "Modern developer articles on .NET 10, EF Core, MS SQL Server, and Angular.";
        var posts = await _postRepository.GetPostsAsync(1, 25, includeDrafts: false);

        var xmlSettings = new XmlWriterSettings
        {
            Encoding = Encoding.UTF8,
            Indent = true
        };

        using var memoryStream = new MemoryStream();
        using (var writer = XmlWriter.Create(memoryStream, xmlSettings))
        {
            writer.WriteStartDocument();
            writer.WriteStartElement("rss");
            writer.WriteAttributeString("version", "2.0");

            writer.WriteStartElement("channel");
            writer.WriteElementString("title", siteTitle);
            writer.WriteElementString("link", $"{baseUrl}/");
            writer.WriteElementString("description", siteDescription);
            writer.WriteElementString("language", "en-us");
            writer.WriteElementString("lastBuildDate", DateTime.UtcNow.ToUniversalTime().ToString("r"));

            foreach (var post in posts.Items)
            {
                var postUrl = $"{baseUrl}/post/{post.Slug}";
                var pubDate = (post.PublishedAt ?? post.CreatedAt).ToUniversalTime();

                writer.WriteStartElement("item");
                writer.WriteElementString("title", post.Title);
                writer.WriteElementString("link", postUrl);
                writer.WriteElementString("guid", postUrl);
                writer.WriteElementString("pubDate", pubDate.ToString("r"));
                writer.WriteElementString("category", post.CategoryName);
                writer.WriteElementString("description", _sanitizer.StripHtml(post.Summary));
                writer.WriteEndElement();
            }

            writer.WriteEndElement();
            writer.WriteEndElement();
            writer.WriteEndDocument();
        }

        return File(memoryStream.ToArray(), "application/rss+xml; charset=utf-8");
    }

    [HttpGet("robots.txt")]
    [HttpGet("/robots.txt")]
    [Produces("text/plain")]
    [ResponseCache(Duration = 300)]
    public IActionResult GetRobotsTxt()
    {
        var baseUrl = GetFrontendBaseUrl();
        var content = $"""
            User-agent: *
            Allow: /
            Disallow: /admin/
            Disallow: /login

            Sitemap: {baseUrl}/sitemap.xml
            """;
        return Content(content, "text/plain", Encoding.UTF8);
    }

    private string GetFrontendBaseUrl()
    {
        var configured = _configuration["Site:FrontendUrl"];
        if (!string.IsNullOrWhiteSpace(configured))
        {
            return configured.TrimEnd('/');
        }
        return $"{Request.Scheme}://{Request.Host}";
    }

    private static void AddUrl(XmlWriter writer, string loc, DateTime lastMod, string changeFreq, string priority)
    {
        writer.WriteStartElement("url");
        writer.WriteElementString("loc", loc);
        writer.WriteElementString("lastmod", lastMod.ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ"));
        writer.WriteElementString("changefreq", changeFreq);
        writer.WriteElementString("priority", priority);
        writer.WriteEndElement();
    }
}

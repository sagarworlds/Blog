using Blog.Core.Interfaces;
using Microsoft.AspNetCore.Mvc;
using System.Text;
using System.Xml;

namespace Blog.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SitemapController : ControllerBase
{
    private readonly IPostRepository _postRepository;
    private readonly ICategoryRepository _categoryRepository;

    public SitemapController(IPostRepository postRepository, ICategoryRepository categoryRepository)
    {
        _postRepository = postRepository;
        _categoryRepository = categoryRepository;
    }

    [HttpGet("sitemap.xml")]
    [Produces("application/xml")]
    public async Task<IActionResult> GetSitemap()
    {
        var baseUrl = $"{Request.Scheme}://{Request.Host}";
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

            // Static Pages
            AddUrl(writer, $"{baseUrl}/", DateTime.UtcNow, "daily", "1.0");
            AddUrl(writer, $"{baseUrl}/search", DateTime.UtcNow, "weekly", "0.8");
            AddUrl(writer, $"{baseUrl}/contact", DateTime.UtcNow, "monthly", "0.5");

            // Category Pages
            foreach (var cat in categories)
            {
                AddUrl(writer, $"{baseUrl}/category/{cat.Slug}", DateTime.UtcNow, "weekly", "0.8");
            }

            // Post Detail Pages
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

    private static void AddUrl(XmlWriter writer, string loc, DateTime lastMod, string changeFreq, string priority)
    {
        writer.WriteStartElement("url");
        writer.WriteElementString("loc", loc);
        writer.WriteElementString("lastmod", lastMod.ToString("yyyy-MM-ddTHH:mm:sszzz"));
        writer.WriteElementString("changefreq", changeFreq);
        writer.WriteElementString("priority", priority);
        writer.WriteEndElement();
    }
}

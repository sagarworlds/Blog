using System.Net;
using System.Text.RegularExpressions;
using Blog.Core.Interfaces;
using Ganss.Xss;

namespace Blog.Infrastructure.Services;

public class HtmlSanitizerService : IHtmlSanitizerService
{
    private readonly HtmlSanitizer _sanitizer;
    private static readonly Regex TagRegex = new("<[^>]+>", RegexOptions.Compiled);
    private static readonly Regex WhitespaceRegex = new(@"\s+", RegexOptions.Compiled);

    public HtmlSanitizerService()
    {
        _sanitizer = new HtmlSanitizer();
        _sanitizer.AllowedTags.Clear();
        string[] allowedTags =
        {
            "p", "br", "hr", "h1", "h2", "h3", "h4", "h5", "h6",
            "strong", "b", "em", "i", "u", "s", "strike", "sub", "sup",
            "blockquote", "pre", "code", "span", "div",
            "ul", "ol", "li",
            "a", "img",
            "table", "thead", "tbody", "tfoot", "tr", "th", "td"
        };
        foreach (var tag in allowedTags)
        {
            _sanitizer.AllowedTags.Add(tag);
        }

        _sanitizer.AllowedAttributes.Clear();
        string[] allowedAttributes =
        {
            "href", "target", "rel", "title",
            "src", "alt", "width", "height", "loading",
            "class", "style", "data-list", "spellcheck", "colspan", "rowspan"
        };
        foreach (var attr in allowedAttributes)
        {
            _sanitizer.AllowedAttributes.Add(attr);
        }

        _sanitizer.AllowedSchemes.Clear();
        _sanitizer.AllowedSchemes.Add("http");
        _sanitizer.AllowedSchemes.Add("https");
        _sanitizer.AllowedSchemes.Add("mailto");

        _sanitizer.AllowedCssProperties.Clear();
        string[] allowedCss =
        {
            "color", "background-color", "text-align", "font-weight",
            "font-style", "text-decoration", "margin-left", "padding-left"
        };
        foreach (var prop in allowedCss)
        {
            _sanitizer.AllowedCssProperties.Add(prop);
        }

        _sanitizer.AllowDataAttributes = false;
    }

    public string Sanitize(string html)
    {
        if (string.IsNullOrWhiteSpace(html)) return string.Empty;
        return _sanitizer.Sanitize(html);
    }

    public string StripHtml(string html)
    {
        if (string.IsNullOrWhiteSpace(html)) return string.Empty;
        var withoutTags = TagRegex.Replace(html, " ");
        var decoded = WebUtility.HtmlDecode(withoutTags);
        return WhitespaceRegex.Replace(decoded, " ").Trim();
    }
}

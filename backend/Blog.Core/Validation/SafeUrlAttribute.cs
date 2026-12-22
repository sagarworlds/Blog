using System.ComponentModel.DataAnnotations;

namespace Blog.Core.Validation;

[AttributeUsage(AttributeTargets.Property | AttributeTargets.Field)]
public sealed class SafeUrlAttribute : ValidationAttribute
{
    public SafeUrlAttribute()
    {
        ErrorMessage = "The field {0} must be a valid http(s) URL or relative /uploads/ path.";
    }

    public override bool IsValid(object? value)
    {
        if (value is null) return true;
        if (value is not string raw) return false;
        if (string.IsNullOrWhiteSpace(raw)) return true;

        var trimmed = raw.Trim();
        if (trimmed.StartsWith("/uploads/", StringComparison.OrdinalIgnoreCase) && !trimmed.Contains(".."))
        {
            return true;
        }

        return Uri.TryCreate(trimmed, UriKind.Absolute, out var uri) &&
               (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps);
    }
}

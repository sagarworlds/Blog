namespace Blog.Core.Entities;

public static class AppRoles
{
    public const string Admin = "Admin";
    public const string Editor = "Editor";
    public const string Author = "Author";

    public const string AdminOrEditor = "Admin,Editor";
    public const string AnyStaff = "Admin,Editor,Author";

    public static readonly string[] All = { Admin, Editor, Author };

    public static bool IsValid(string? role) =>
        !string.IsNullOrWhiteSpace(role) && All.Contains(role, StringComparer.OrdinalIgnoreCase);

    public static string Normalize(string role) =>
        All.First(r => r.Equals(role.Trim(), StringComparison.OrdinalIgnoreCase));
}

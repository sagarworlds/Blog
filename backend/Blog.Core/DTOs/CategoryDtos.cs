using System.ComponentModel.DataAnnotations;

namespace Blog.Core.DTOs;

public class CategoryDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string ColorCode { get; set; } = "#6366f1";
    public string Icon { get; set; } = "folder";
    public int PostCount { get; set; }
}

public class CreateCategoryDto
{
    [Required]
    [StringLength(100, MinimumLength = 2)]
    public string Name { get; set; } = string.Empty;

    [StringLength(500)]
    public string? Description { get; set; }

    [Required]
    [RegularExpression("^#[0-9a-fA-F]{6}$", ErrorMessage = "ColorCode must be a 6-digit hex color like #6366f1.")]
    public string ColorCode { get; set; } = "#6366f1";

    [Required]
    [StringLength(50, MinimumLength = 1)]
    [RegularExpression("^[a-z0-9-]+$", ErrorMessage = "Icon must contain only lowercase letters, numbers, and hyphens.")]
    public string Icon { get; set; } = "folder";
}

public class TagDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public int PostCount { get; set; }
}

public class TagRefDto
{
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
}

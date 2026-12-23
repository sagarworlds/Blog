using System.ComponentModel.DataAnnotations;
using Blog.Core.Validation;

namespace Blog.Core.DTOs;

public class PostDto
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string Summary { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public string CoverImage { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public DateTime? PublishedAt { get; set; }
    public bool IsPublished { get; set; }
    public bool IsScheduled { get; set; }
    public bool IsFeatured { get; set; }
    public int ViewCount { get; set; }
    public int ReadingTimeMinutes { get; set; }
    public string? MetaTitle { get; set; }
    public string? MetaDescription { get; set; }

    public int CategoryId { get; set; }
    public string CategoryName { get; set; } = string.Empty;
    public string CategorySlug { get; set; } = string.Empty;

    public int AuthorId { get; set; }
    public string AuthorName { get; set; } = string.Empty;
    public string? AuthorBio { get; set; }
    public string? AuthorAvatar { get; set; }

    public List<string> Tags { get; set; } = new();
    public List<TagRefDto> TagDetails { get; set; } = new();
    public List<CommentDto> Comments { get; set; } = new();
}

public class PostListDto
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string Summary { get; set; } = string.Empty;
    public string CoverImage { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public DateTime? PublishedAt { get; set; }
    public bool IsPublished { get; set; }
    public bool IsScheduled { get; set; }
    public bool IsFeatured { get; set; }
    public int ViewCount { get; set; }
    public int ReadingTimeMinutes { get; set; }
    public string CategoryName { get; set; } = string.Empty;
    public string CategorySlug { get; set; } = string.Empty;
    public string CategoryColor { get; set; } = "#6366f1";
    public int AuthorId { get; set; }
    public string AuthorName { get; set; } = string.Empty;
    public List<string> Tags { get; set; } = new();
    public List<TagRefDto> TagDetails { get; set; } = new();
    public int CommentCount { get; set; }
}

public class CreatePostDto
{
    [Required]
    [StringLength(200, MinimumLength = 3)]
    public string Title { get; set; } = string.Empty;

    [Required]
    [StringLength(600, MinimumLength = 10)]
    public string Summary { get; set; } = string.Empty;

    [Required]
    [MinLength(10)]
    public string Content { get; set; } = string.Empty;

    [StringLength(500)]
    [SafeUrl]
    public string CoverImage { get; set; } = string.Empty;

    public bool IsPublished { get; set; } = true;
    public bool IsFeatured { get; set; } = false;
    public DateTime? PublishedAt { get; set; }

    [StringLength(160)]
    public string? MetaTitle { get; set; }

    [StringLength(320)]
    public string? MetaDescription { get; set; }

    [Range(1, int.MaxValue, ErrorMessage = "Please select a valid category.")]
    public int CategoryId { get; set; }

    public List<string> Tags { get; set; } = new();
}

public class UpdatePostDto : CreatePostDto
{
    [Range(1, int.MaxValue)]
    public int Id { get; set; }

    [StringLength(200)]
    public string? ChangeNote { get; set; }
}

public class TogglePublishDto
{
    public bool IsPublished { get; set; }
}

public class PostRevisionDto
{
    public int Id { get; set; }
    public int PostId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Summary { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public string CoverImage { get; set; } = string.Empty;
    public string EditedByName { get; set; } = "System";
    public string? ChangeNote { get; set; }
    public DateTime CreatedAt { get; set; }
}

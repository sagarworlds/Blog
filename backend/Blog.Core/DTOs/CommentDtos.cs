using System.ComponentModel.DataAnnotations;

namespace Blog.Core.DTOs;

public class CommentDto
{
    public int Id { get; set; }
    public int PostId { get; set; }
    public string AuthorName { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public bool IsApproved { get; set; }
}

public class AdminCommentDto
{
    public int Id { get; set; }
    public int PostId { get; set; }
    public string PostTitle { get; set; } = string.Empty;
    public string PostSlug { get; set; } = string.Empty;
    public string AuthorName { get; set; } = string.Empty;
    public string AuthorEmail { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public bool IsApproved { get; set; }
}

public class CreateCommentDto
{
    [Range(1, int.MaxValue)]
    public int PostId { get; set; }

    [Required]
    [StringLength(100, MinimumLength = 2)]
    public string AuthorName { get; set; } = string.Empty;

    [Required]
    [EmailAddress]
    [StringLength(256)]
    public string AuthorEmail { get; set; } = string.Empty;

    [Required]
    [StringLength(2000, MinimumLength = 2)]
    public string Content { get; set; } = string.Empty;
}

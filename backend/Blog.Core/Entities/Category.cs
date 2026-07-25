namespace Blog.Core.Entities;

public class Category
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string ColorCode { get; set; } = "#6366f1";
    public string Icon { get; set; } = "folder";
    
    public ICollection<Post> Posts { get; set; } = new List<Post>();
}

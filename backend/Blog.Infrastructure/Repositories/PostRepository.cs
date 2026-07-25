using Blog.Core.DTOs;
using Blog.Core.Entities;
using Blog.Core.Interfaces;
using Blog.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using System.Text.RegularExpressions;

namespace Blog.Infrastructure.Repositories;

public class PostRepository : IPostRepository
{
    private readonly BlogDbContext _context;

    public PostRepository(BlogDbContext context)
    {
        _context = context;
    }

    public async Task<PagedResult<PostListDto>> GetPostsAsync(int page = 1, int pageSize = 10, string? categorySlug = null, string? tagSlug = null, string? searchTerm = null, bool includeDrafts = false)
    {
        var query = _context.Posts
            .Include(p => p.Category)
            .Include(p => p.Author)
            .Include(p => p.PostTags).ThenInclude(pt => pt.Tag)
            .Include(p => p.Comments)
            .AsQueryable();

        if (!includeDrafts)
        {
            query = query.Where(p => p.IsPublished);
        }

        if (!string.IsNullOrWhiteSpace(categorySlug))
        {
            query = query.Where(p => p.Category.Slug == categorySlug.ToLower());
        }

        if (!string.IsNullOrWhiteSpace(tagSlug))
        {
            query = query.Where(p => p.PostTags.Any(pt => pt.Tag.Slug == tagSlug.ToLower()));
        }

        if (!string.IsNullOrWhiteSpace(searchTerm))
        {
            var term = searchTerm.Trim().ToLower();
            query = query.Where(p => p.Title.ToLower().Contains(term) ||
                                     p.Summary.ToLower().Contains(term) ||
                                     p.Content.ToLower().Contains(term) ||
                                     p.PostTags.Any(pt => pt.Tag.Name.ToLower().Contains(term)));
        }

        var totalItems = await query.CountAsync();

        var items = await query
            .OrderByDescending(p => p.PublishedAt ?? p.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(p => new PostListDto
            {
                Id = p.Id,
                Title = p.Title,
                Slug = p.Slug,
                Summary = p.Summary,
                CoverImage = p.CoverImage,
                CreatedAt = p.CreatedAt,
                PublishedAt = p.PublishedAt,
                IsPublished = p.IsPublished,
                IsFeatured = p.IsFeatured,
                ViewCount = p.ViewCount,
                ReadingTimeMinutes = p.ReadingTimeMinutes,
                CategoryName = p.Category.Name,
                CategorySlug = p.Category.Slug,
                CategoryColor = p.Category.ColorCode,
                AuthorName = p.Author.FullName,
                Tags = p.PostTags.Select(pt => pt.Tag.Name).ToList(),
                CommentCount = p.Comments.Count(c => c.IsApproved)
            })
            .ToListAsync();

        return new PagedResult<PostListDto>
        {
            Items = items,
            TotalItems = totalItems,
            PageNumber = page,
            PageSize = pageSize
        };
    }

    public async Task<PostDto?> GetPostBySlugAsync(string slug)
    {
        var post = await _context.Posts
            .Include(p => p.Category)
            .Include(p => p.Author)
            .Include(p => p.PostTags).ThenInclude(pt => pt.Tag)
            .Include(p => p.Comments)
            .FirstOrDefaultAsync(p => p.Slug == slug.ToLower());

        if (post == null) return null;

        return MapToDto(post);
    }

    public async Task<PostDto?> GetPostByIdAsync(int id)
    {
        var post = await _context.Posts
            .Include(p => p.Category)
            .Include(p => p.Author)
            .Include(p => p.PostTags).ThenInclude(pt => pt.Tag)
            .Include(p => p.Comments)
            .FirstOrDefaultAsync(p => p.Id == id);

        if (post == null) return null;

        return MapToDto(post);
    }

    public async Task<IEnumerable<PostListDto>> GetFeaturedPostsAsync(int count = 5)
    {
        return await _context.Posts
            .Where(p => p.IsPublished && p.IsFeatured)
            .OrderByDescending(p => p.PublishedAt ?? p.CreatedAt)
            .Take(count)
            .Select(p => new PostListDto
            {
                Id = p.Id,
                Title = p.Title,
                Slug = p.Slug,
                Summary = p.Summary,
                CoverImage = p.CoverImage,
                CreatedAt = p.CreatedAt,
                PublishedAt = p.PublishedAt,
                IsPublished = p.IsPublished,
                IsFeatured = p.IsFeatured,
                ViewCount = p.ViewCount,
                ReadingTimeMinutes = p.ReadingTimeMinutes,
                CategoryName = p.Category.Name,
                CategorySlug = p.Category.Slug,
                CategoryColor = p.Category.ColorCode,
                AuthorName = p.Author.FullName,
                Tags = p.PostTags.Select(pt => pt.Tag.Name).ToList(),
                CommentCount = p.Comments.Count(c => c.IsApproved)
            })
            .ToListAsync();
    }

    public async Task<Post> CreatePostAsync(CreatePostDto dto, int authorId)
    {
        var slug = GenerateSlug(dto.Title);
        var readingTime = CalculateReadingTime(dto.Content);

        var post = new Post
        {
            Title = dto.Title,
            Slug = slug,
            Summary = dto.Summary,
            Content = dto.Content,
            CoverImage = dto.CoverImage,
            IsPublished = dto.IsPublished,
            IsFeatured = dto.IsFeatured,
            MetaTitle = dto.MetaTitle ?? dto.Title,
            MetaDescription = dto.MetaDescription ?? dto.Summary,
            CategoryId = dto.CategoryId,
            AuthorId = authorId,
            CreatedAt = DateTime.UtcNow,
            PublishedAt = dto.IsPublished ? DateTime.UtcNow : null,
            ReadingTimeMinutes = readingTime
        };

        _context.Posts.Add(post);
        await _context.SaveChangesAsync();

        if (dto.Tags != null && dto.Tags.Any())
        {
            await AttachTagsToPost(post.Id, dto.Tags);
        }

        return post;
    }

    public async Task<Post?> UpdatePostAsync(UpdatePostDto dto)
    {
        var post = await _context.Posts
            .Include(p => p.PostTags)
            .FirstOrDefaultAsync(p => p.Id == dto.Id);

        if (post == null) return null;

        post.Title = dto.Title;
        post.Slug = GenerateSlug(dto.Title);
        post.Summary = dto.Summary;
        post.Content = dto.Content;
        post.CoverImage = dto.CoverImage;
        post.IsFeatured = dto.IsFeatured;
        post.MetaTitle = dto.MetaTitle ?? dto.Title;
        post.MetaDescription = dto.MetaDescription ?? dto.Summary;
        post.CategoryId = dto.CategoryId;
        post.UpdatedAt = DateTime.UtcNow;
        post.ReadingTimeMinutes = CalculateReadingTime(dto.Content);

        if (!post.IsPublished && dto.IsPublished)
        {
            post.PublishedAt = DateTime.UtcNow;
        }
        post.IsPublished = dto.IsPublished;

        // Clear existing tags and re-attach
        _context.PostTags.RemoveRange(post.PostTags);
        await _context.SaveChangesAsync();

        if (dto.Tags != null && dto.Tags.Any())
        {
            await AttachTagsToPost(post.Id, dto.Tags);
        }

        await _context.SaveChangesAsync();
        return post;
    }

    public async Task<bool> DeletePostAsync(int id)
    {
        var post = await _context.Posts.FindAsync(id);
        if (post == null) return false;

        _context.Posts.Remove(post);
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task IncrementViewCountAsync(int id)
    {
        var post = await _context.Posts.FindAsync(id);
        if (post != null)
        {
            post.ViewCount++;
            await _context.SaveChangesAsync();
        }
    }

    public async Task<CommentDto> AddCommentAsync(CreateCommentDto dto)
    {
        var comment = new Comment
        {
            PostId = dto.PostId,
            AuthorName = dto.AuthorName,
            AuthorEmail = dto.AuthorEmail,
            Content = dto.Content,
            CreatedAt = DateTime.UtcNow,
            IsApproved = true
        };

        _context.Comments.Add(comment);
        await _context.SaveChangesAsync();

        return new CommentDto
        {
            Id = comment.Id,
            PostId = comment.PostId,
            AuthorName = comment.AuthorName,
            Content = comment.Content,
            CreatedAt = comment.CreatedAt
        };
    }

    public async Task<IEnumerable<TagDto>> GetAllTagsAsync()
    {
        return await _context.Tags
            .Select(t => new TagDto
            {
                Id = t.Id,
                Name = t.Name,
                Slug = t.Slug,
                PostCount = t.PostTags.Count(pt => pt.Post.IsPublished)
            })
            .ToListAsync();
    }

    private async Task AttachTagsToPost(int postId, List<string> tagNames)
    {
        foreach (var tagName in tagNames.Select(t => t.Trim()).Distinct())
        {
            if (string.IsNullOrWhiteSpace(tagName)) continue;

            var tagSlug = GenerateSlug(tagName);
            var tag = await _context.Tags.FirstOrDefaultAsync(t => t.Slug == tagSlug);

            if (tag == null)
            {
                tag = new Tag { Name = tagName, Slug = tagSlug };
                _context.Tags.Add(tag);
                await _context.SaveChangesAsync();
            }

            _context.PostTags.Add(new PostTag { PostId = postId, TagId = tag.Id });
        }

        await _context.SaveChangesAsync();
    }

    private static PostDto MapToDto(Post p)
    {
        return new PostDto
        {
            Id = p.Id,
            Title = p.Title,
            Slug = p.Slug,
            Summary = p.Summary,
            Content = p.Content,
            CoverImage = p.CoverImage,
            CreatedAt = p.CreatedAt,
            UpdatedAt = p.UpdatedAt,
            PublishedAt = p.PublishedAt,
            IsPublished = p.IsPublished,
            IsFeatured = p.IsFeatured,
            ViewCount = p.ViewCount,
            ReadingTimeMinutes = p.ReadingTimeMinutes,
            MetaTitle = p.MetaTitle,
            MetaDescription = p.MetaDescription,
            CategoryId = p.CategoryId,
            CategoryName = p.Category.Name,
            CategorySlug = p.Category.Slug,
            AuthorName = p.Author.FullName,
            AuthorAvatar = p.Author.AvatarUrl,
            Tags = p.PostTags.Select(pt => pt.Tag.Name).ToList(),
            Comments = p.Comments
                .Where(c => c.IsApproved)
                .OrderByDescending(c => c.CreatedAt)
                .Select(c => new CommentDto
                {
                    Id = c.Id,
                    PostId = c.PostId,
                    AuthorName = c.AuthorName,
                    Content = c.Content,
                    CreatedAt = c.CreatedAt
                }).ToList()
        };
    }

    private static string GenerateSlug(string phrase)
    {
        string str = phrase.ToLower().Trim();
        str = Regex.Replace(str, @"[^a-z0-9\s-]", "");
        str = Regex.Replace(str, @"\s+", " ").Trim();
        str = Regex.Replace(str, @"\s", "-");
        return str;
    }

    private static int CalculateReadingTime(string content)
    {
        if (string.IsNullOrWhiteSpace(content)) return 1;
        var words = content.Split(new[] { ' ', '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries).Length;
        return Math.Max(1, (int)Math.Ceiling(words / 200.0));
    }
}

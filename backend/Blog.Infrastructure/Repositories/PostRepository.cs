using System.Text.RegularExpressions;
using Blog.Core.DTOs;
using Blog.Core.Entities;
using Blog.Core.Interfaces;
using Blog.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Blog.Infrastructure.Repositories;

public class PostRepository : IPostRepository
{
    private readonly BlogDbContext _context;
    private readonly IHtmlSanitizerService _sanitizer;

    public PostRepository(BlogDbContext context, IHtmlSanitizerService sanitizer)
    {
        _context = context;
        _sanitizer = sanitizer;
    }

    public async Task<PagedResult<PostListDto>> GetPostsAsync(
        int page = 1,
        int pageSize = 10,
        string? categorySlug = null,
        string? tagSlug = null,
        string? searchTerm = null,
        bool includeDrafts = false,
        string? sort = null,
        string? status = null,
        int? authorIdFilter = null)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);
        var now = DateTime.UtcNow;

        var query = _context.Posts.AsNoTracking().AsQueryable();

        if (authorIdFilter.HasValue)
        {
            query = query.Where(p => p.AuthorId == authorIdFilter.Value);
        }

        if (!includeDrafts)
        {
            query = query.Where(p => p.IsPublished && (!p.PublishedAt.HasValue || p.PublishedAt <= now));
        }
        else if (!string.IsNullOrWhiteSpace(status))
        {
            var normalizedStatus = status.Trim().ToLowerInvariant();
            query = normalizedStatus switch
            {
                "published" => query.Where(p => p.IsPublished && (!p.PublishedAt.HasValue || p.PublishedAt <= now)),
                "scheduled" => query.Where(p => p.IsPublished && p.PublishedAt.HasValue && p.PublishedAt > now),
                "draft" => query.Where(p => !p.IsPublished),
                _ => query
            };
        }

        if (!string.IsNullOrWhiteSpace(categorySlug))
        {
            var catSlug = categorySlug.Trim().ToLowerInvariant();
            query = query.Where(p => p.Category.Slug == catSlug);
        }

        if (!string.IsNullOrWhiteSpace(tagSlug))
        {
            var normalizedTagSlug = tagSlug.Trim().ToLowerInvariant();
            query = query.Where(p => p.PostTags.Any(pt => pt.Tag.Slug == normalizedTagSlug));
        }

        if (!string.IsNullOrWhiteSpace(searchTerm))
        {
            var term = searchTerm.Trim().ToLowerInvariant();
            query = query.Where(p =>
                p.Title.ToLower().Contains(term) ||
                p.Summary.ToLower().Contains(term) ||
                p.Content.ToLower().Contains(term) ||
                p.PostTags.Any(pt => pt.Tag.Name.ToLower().Contains(term) || pt.Tag.Slug.Contains(term)));
        }

        var totalItems = await query.CountAsync();

        var orderedQuery = (sort?.Trim().ToLowerInvariant()) switch
        {
            "oldest" => query.OrderBy(p => p.PublishedAt ?? p.CreatedAt),
            "views" => query.OrderByDescending(p => p.ViewCount).ThenByDescending(p => p.PublishedAt ?? p.CreatedAt),
            "title" => query.OrderBy(p => p.Title),
            _ => query.OrderByDescending(p => p.PublishedAt ?? p.CreatedAt)
        };

        var items = await orderedQuery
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
                IsScheduled = p.IsPublished && p.PublishedAt.HasValue && p.PublishedAt > now,
                IsFeatured = p.IsFeatured,
                ViewCount = p.ViewCount,
                ReadingTimeMinutes = p.ReadingTimeMinutes,
                CategoryName = p.Category.Name,
                CategorySlug = p.Category.Slug,
                CategoryColor = p.Category.ColorCode,
                AuthorId = p.AuthorId,
                AuthorName = p.Author.FullName,
                Tags = p.PostTags.Select(pt => pt.Tag.Name).ToList(),
                TagDetails = p.PostTags.Select(pt => new TagRefDto
                {
                    Name = pt.Tag.Name,
                    Slug = pt.Tag.Slug
                }).ToList(),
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

    public async Task<PostDto?> GetPostBySlugAsync(string slug, bool includeUnapprovedComments = false)
    {
        var normalizedSlug = slug.Trim().ToLowerInvariant();
        var post = await _context.Posts
            .AsNoTracking()
            .AsSplitQuery()
            .Include(p => p.Category)
            .Include(p => p.Author)
            .Include(p => p.PostTags).ThenInclude(pt => pt.Tag)
            .Include(p => p.Comments)
            .FirstOrDefaultAsync(p => p.Slug == normalizedSlug);

        return post == null ? null : MapToDto(post, includeUnapprovedComments);
    }

    public async Task<PostDto?> GetPostByIdAsync(int id, bool includeUnapprovedComments = true)
    {
        var post = await _context.Posts
            .AsNoTracking()
            .AsSplitQuery()
            .Include(p => p.Category)
            .Include(p => p.Author)
            .Include(p => p.PostTags).ThenInclude(pt => pt.Tag)
            .Include(p => p.Comments)
            .FirstOrDefaultAsync(p => p.Id == id);

        return post == null ? null : MapToDto(post, includeUnapprovedComments);
    }

    public async Task<IEnumerable<PostListDto>> GetFeaturedPostsAsync(int count = 5)
    {
        count = Math.Clamp(count, 1, 20);
        var now = DateTime.UtcNow;

        return await _context.Posts
            .AsNoTracking()
            .Where(p => p.IsPublished && (!p.PublishedAt.HasValue || p.PublishedAt <= now) && p.IsFeatured)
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
                IsScheduled = false,
                IsFeatured = p.IsFeatured,
                ViewCount = p.ViewCount,
                ReadingTimeMinutes = p.ReadingTimeMinutes,
                CategoryName = p.Category.Name,
                CategorySlug = p.Category.Slug,
                CategoryColor = p.Category.ColorCode,
                AuthorId = p.AuthorId,
                AuthorName = p.Author.FullName,
                Tags = p.PostTags.Select(pt => pt.Tag.Name).ToList(),
                TagDetails = p.PostTags.Select(pt => new TagRefDto
                {
                    Name = pt.Tag.Name,
                    Slug = pt.Tag.Slug
                }).ToList(),
                CommentCount = p.Comments.Count(c => c.IsApproved)
            })
            .ToListAsync();
    }

    public async Task<IEnumerable<PostListDto>> GetRelatedPostsAsync(string slug, int count = 3)
    {
        count = Math.Clamp(count, 1, 10);
        var normalizedSlug = slug.Trim().ToLowerInvariant();
        var now = DateTime.UtcNow;

        var source = await _context.Posts
            .AsNoTracking()
            .Where(p => p.Slug == normalizedSlug)
            .Select(p => new
            {
                p.Id,
                p.CategoryId,
                TagIds = p.PostTags.Select(pt => pt.TagId).ToList()
            })
            .FirstOrDefaultAsync();

        if (source == null) return Enumerable.Empty<PostListDto>();

        var tagIds = source.TagIds;
        return await _context.Posts
            .AsNoTracking()
            .Where(p => p.IsPublished && (!p.PublishedAt.HasValue || p.PublishedAt <= now) && p.Id != source.Id &&
                        (p.CategoryId == source.CategoryId || p.PostTags.Any(pt => tagIds.Contains(pt.TagId))))
            .OrderByDescending(p => p.PostTags.Count(pt => tagIds.Contains(pt.TagId)))
            .ThenByDescending(p => p.CategoryId == source.CategoryId)
            .ThenByDescending(p => p.PublishedAt ?? p.CreatedAt)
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
                IsScheduled = false,
                IsFeatured = p.IsFeatured,
                ViewCount = p.ViewCount,
                ReadingTimeMinutes = p.ReadingTimeMinutes,
                CategoryName = p.Category.Name,
                CategorySlug = p.Category.Slug,
                CategoryColor = p.Category.ColorCode,
                AuthorId = p.AuthorId,
                AuthorName = p.Author.FullName,
                Tags = p.PostTags.Select(pt => pt.Tag.Name).ToList(),
                TagDetails = p.PostTags.Select(pt => new TagRefDto
                {
                    Name = pt.Tag.Name,
                    Slug = pt.Tag.Slug
                }).ToList(),
                CommentCount = p.Comments.Count(c => c.IsApproved)
            })
            .ToListAsync();
    }

    public async Task<Post> CreatePostAsync(CreatePostDto dto, int authorId)
    {
        var slug = await GenerateUniqueSlugAsync(dto.Title);
        var sanitizedContent = _sanitizer.Sanitize(dto.Content);
        var readingTime = CalculateReadingTime(sanitizedContent);
        var publishedAt = ResolvePublishedAt(dto.IsPublished, dto.PublishedAt, existingPublishedAt: null);

        var post = new Post
        {
            Title = dto.Title.Trim(),
            Slug = slug,
            Summary = dto.Summary.Trim(),
            Content = sanitizedContent,
            CoverImage = dto.CoverImage.Trim(),
            IsPublished = dto.IsPublished,
            IsFeatured = dto.IsFeatured,
            MetaTitle = string.IsNullOrWhiteSpace(dto.MetaTitle) ? dto.Title.Trim() : dto.MetaTitle.Trim(),
            MetaDescription = string.IsNullOrWhiteSpace(dto.MetaDescription) ? dto.Summary.Trim() : dto.MetaDescription.Trim(),
            CategoryId = dto.CategoryId,
            AuthorId = authorId,
            CreatedAt = DateTime.UtcNow,
            PublishedAt = publishedAt,
            ReadingTimeMinutes = readingTime
        };

        _context.Posts.Add(post);
        await _context.SaveChangesAsync();

        if (dto.Tags != null && dto.Tags.Count > 0)
        {
            await AttachTagsToPost(post.Id, dto.Tags);
        }

        return post;
    }

    public async Task<Post?> UpdatePostAsync(UpdatePostDto dto, int editorUserId)
    {
        var post = await _context.Posts
            .Include(p => p.PostTags)
            .FirstOrDefaultAsync(p => p.Id == dto.Id);

        if (post == null) return null;

        // Snapshot previous version before mutating
        _context.PostRevisions.Add(new PostRevision
        {
            PostId = post.Id,
            Title = post.Title,
            Summary = post.Summary,
            Content = post.Content,
            CoverImage = post.CoverImage,
            EditedByUserId = editorUserId,
            ChangeNote = string.IsNullOrWhiteSpace(dto.ChangeNote) ? "Updated article" : dto.ChangeNote.Trim(),
            CreatedAt = DateTime.UtcNow
        });

        var sanitizedContent = _sanitizer.Sanitize(dto.Content);

        post.Title = dto.Title.Trim();
        post.Slug = await GenerateUniqueSlugAsync(dto.Title, excludePostId: post.Id);
        post.Summary = dto.Summary.Trim();
        post.Content = sanitizedContent;
        post.CoverImage = dto.CoverImage.Trim();
        post.IsFeatured = dto.IsFeatured;
        post.MetaTitle = string.IsNullOrWhiteSpace(dto.MetaTitle) ? dto.Title.Trim() : dto.MetaTitle.Trim();
        post.MetaDescription = string.IsNullOrWhiteSpace(dto.MetaDescription) ? dto.Summary.Trim() : dto.MetaDescription.Trim();
        post.CategoryId = dto.CategoryId;
        post.UpdatedAt = DateTime.UtcNow;
        post.ReadingTimeMinutes = CalculateReadingTime(sanitizedContent);
        post.PublishedAt = ResolvePublishedAt(dto.IsPublished, dto.PublishedAt, post.PublishedAt);
        post.IsPublished = dto.IsPublished;

        _context.PostTags.RemoveRange(post.PostTags);
        await _context.SaveChangesAsync();

        if (dto.Tags != null && dto.Tags.Count > 0)
        {
            await AttachTagsToPost(post.Id, dto.Tags);
        }

        return post;
    }

    public async Task<IEnumerable<PostRevisionDto>> GetRevisionsAsync(int postId)
    {
        return await _context.PostRevisions
            .AsNoTracking()
            .Where(r => r.PostId == postId)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new PostRevisionDto
            {
                Id = r.Id,
                PostId = r.PostId,
                Title = r.Title,
                Summary = r.Summary,
                Content = r.Content,
                CoverImage = r.CoverImage,
                EditedByName = r.EditedByUser != null ? r.EditedByUser.FullName : "System",
                ChangeNote = r.ChangeNote,
                CreatedAt = r.CreatedAt
            })
            .ToListAsync();
    }

    public async Task<PostDto?> RestoreRevisionAsync(int postId, int revisionId, int editorUserId)
    {
        var post = await _context.Posts.FindAsync(postId);
        var revision = await _context.PostRevisions
            .FirstOrDefaultAsync(r => r.Id == revisionId && r.PostId == postId);

        if (post == null || revision == null) return null;

        // Snapshot current version before restoring
        _context.PostRevisions.Add(new PostRevision
        {
            PostId = post.Id,
            Title = post.Title,
            Summary = post.Summary,
            Content = post.Content,
            CoverImage = post.CoverImage,
            EditedByUserId = editorUserId,
            ChangeNote = $"Before restoring revision #{revisionId}",
            CreatedAt = DateTime.UtcNow
        });

        var sanitizedContent = _sanitizer.Sanitize(revision.Content);
        post.Title = revision.Title;
        post.Slug = await GenerateUniqueSlugAsync(revision.Title, excludePostId: post.Id);
        post.Summary = revision.Summary;
        post.Content = sanitizedContent;
        post.CoverImage = revision.CoverImage;
        post.ReadingTimeMinutes = CalculateReadingTime(sanitizedContent);
        post.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return await GetPostByIdAsync(post.Id, includeUnapprovedComments: true);
    }

    public async Task<bool> SetPublishStatusAsync(int id, bool isPublished)
    {
        var post = await _context.Posts.FindAsync(id);
        if (post == null) return false;

        if (!post.IsPublished && isPublished && post.PublishedAt == null)
        {
            post.PublishedAt = DateTime.UtcNow;
        }
        post.IsPublished = isPublished;
        post.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return true;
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
        await _context.Posts
            .Where(p => p.Id == id)
            .ExecuteUpdateAsync(setters => setters.SetProperty(p => p.ViewCount, p => p.ViewCount + 1));
    }

    public async Task<CommentDto> AddCommentAsync(CreateCommentDto dto, bool autoApprove = false)
    {
        var comment = new Comment
        {
            PostId = dto.PostId,
            AuthorName = dto.AuthorName.Trim(),
            AuthorEmail = dto.AuthorEmail.Trim().ToLowerInvariant(),
            Content = dto.Content.Trim(),
            CreatedAt = DateTime.UtcNow,
            IsApproved = autoApprove
        };

        _context.Comments.Add(comment);
        await _context.SaveChangesAsync();

        return new CommentDto
        {
            Id = comment.Id,
            PostId = comment.PostId,
            AuthorName = comment.AuthorName,
            Content = comment.Content,
            CreatedAt = comment.CreatedAt,
            IsApproved = comment.IsApproved
        };
    }

    public async Task<IEnumerable<AdminCommentDto>> GetCommentsAsync(string? status = null)
    {
        var query = _context.Comments.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(status))
        {
            var normalized = status.Trim().ToLowerInvariant();
            if (normalized == "pending") query = query.Where(c => !c.IsApproved);
            else if (normalized == "approved") query = query.Where(c => c.IsApproved);
        }

        return await query
            .OrderByDescending(c => c.CreatedAt)
            .Select(c => new AdminCommentDto
            {
                Id = c.Id,
                PostId = c.PostId,
                PostTitle = c.Post.Title,
                PostSlug = c.Post.Slug,
                AuthorName = c.AuthorName,
                AuthorEmail = c.AuthorEmail,
                Content = c.Content,
                CreatedAt = c.CreatedAt,
                IsApproved = c.IsApproved
            })
            .ToListAsync();
    }

    public async Task<bool> SetCommentApprovalAsync(int id, bool isApproved)
    {
        var comment = await _context.Comments.FindAsync(id);
        if (comment == null) return false;

        comment.IsApproved = isApproved;
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DeleteCommentAsync(int id)
    {
        var comment = await _context.Comments.FindAsync(id);
        if (comment == null) return false;

        _context.Comments.Remove(comment);
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<IEnumerable<TagDto>> GetAllTagsAsync()
    {
        var now = DateTime.UtcNow;
        return await _context.Tags
            .AsNoTracking()
            .OrderBy(t => t.Name)
            .Select(t => new TagDto
            {
                Id = t.Id,
                Name = t.Name,
                Slug = t.Slug,
                PostCount = t.PostTags.Count(pt =>
                    pt.Post.IsPublished && (!pt.Post.PublishedAt.HasValue || pt.Post.PublishedAt <= now))
            })
            .ToListAsync();
    }

    public async Task<bool> DeleteTagAsync(int id)
    {
        var tag = await _context.Tags.FindAsync(id);
        if (tag == null) return false;

        _context.Tags.Remove(tag);
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<DashboardStatsDto> GetDashboardStatsAsync()
    {
        var now = DateTime.UtcNow;
        var totalPosts = await _context.Posts.CountAsync();
        var livePublished = await _context.Posts.CountAsync(p => p.IsPublished && (!p.PublishedAt.HasValue || p.PublishedAt <= now));
        var scheduledPosts = await _context.Posts.CountAsync(p => p.IsPublished && p.PublishedAt.HasValue && p.PublishedAt > now);
        var totalViews = await _context.Posts.SumAsync(p => (long)p.ViewCount);
        var categoriesCount = await _context.Categories.CountAsync();
        var totalMessages = await _context.ContactMessages.CountAsync();
        var unreadMessages = await _context.ContactMessages.CountAsync(m => !m.IsRead);
        var totalComments = await _context.Comments.CountAsync();
        var pendingComments = await _context.Comments.CountAsync(c => !c.IsApproved);
        var subscribers = await _context.NewsletterSubscribers.CountAsync(s => s.IsActive);
        var usersCount = await _context.Users.CountAsync(u => u.IsActive);

        return new DashboardStatsDto
        {
            TotalPosts = totalPosts,
            PublishedPosts = livePublished,
            ScheduledPosts = scheduledPosts,
            DraftPosts = totalPosts - livePublished - scheduledPosts,
            TotalViews = totalViews,
            CategoriesCount = categoriesCount,
            TotalMessages = totalMessages,
            UnreadMessages = unreadMessages,
            PendingComments = pendingComments,
            TotalComments = totalComments,
            NewsletterSubscribers = subscribers,
            UsersCount = usersCount
        };
    }

    private static DateTime? ResolvePublishedAt(bool isPublished, DateTime? requested, DateTime? existingPublishedAt)
    {
        if (requested.HasValue)
        {
            return requested.Value.Kind == DateTimeKind.Utc
                ? requested.Value
                : DateTime.SpecifyKind(requested.Value, DateTimeKind.Utc);
        }

        if (isPublished)
        {
            return existingPublishedAt ?? DateTime.UtcNow;
        }

        return existingPublishedAt;
    }

    private async Task AttachTagsToPost(int postId, List<string> tagNames)
    {
        var seenSlugs = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        foreach (var raw in tagNames)
        {
            var tagName = raw?.Trim();
            if (string.IsNullOrWhiteSpace(tagName)) continue;

            var tagSlug = GenerateSlug(tagName);
            if (!seenSlugs.Add(tagSlug)) continue;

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

    private async Task<string> GenerateUniqueSlugAsync(string title, int? excludePostId = null)
    {
        var baseSlug = GenerateSlug(title);
        var candidate = baseSlug;
        var suffix = 2;

        while (await _context.Posts.AnyAsync(p => p.Slug == candidate && (!excludePostId.HasValue || p.Id != excludePostId.Value)))
        {
            candidate = $"{baseSlug}-{suffix}";
            suffix++;
        }

        return candidate;
    }

    private static PostDto MapToDto(Post p, bool includeUnapprovedComments)
    {
        var now = DateTime.UtcNow;
        var tagDetails = p.PostTags
            .Select(pt => new TagRefDto { Name = pt.Tag.Name, Slug = pt.Tag.Slug })
            .ToList();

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
            IsScheduled = p.IsPublished && p.PublishedAt.HasValue && p.PublishedAt > now,
            IsFeatured = p.IsFeatured,
            ViewCount = p.ViewCount,
            ReadingTimeMinutes = p.ReadingTimeMinutes,
            MetaTitle = p.MetaTitle,
            MetaDescription = p.MetaDescription,
            CategoryId = p.CategoryId,
            CategoryName = p.Category.Name,
            CategorySlug = p.Category.Slug,
            AuthorId = p.AuthorId,
            AuthorName = p.Author.FullName,
            AuthorBio = p.Author.Bio,
            AuthorAvatar = p.Author.AvatarUrl,
            Tags = tagDetails.Select(t => t.Name).ToList(),
            TagDetails = tagDetails,
            Comments = p.Comments
                .Where(c => includeUnapprovedComments || c.IsApproved)
                .OrderByDescending(c => c.CreatedAt)
                .Select(c => new CommentDto
                {
                    Id = c.Id,
                    PostId = c.PostId,
                    AuthorName = c.AuthorName,
                    Content = c.Content,
                    CreatedAt = c.CreatedAt,
                    IsApproved = c.IsApproved
                }).ToList()
        };
    }

    public static string GenerateSlug(string phrase)
    {
        string str = (phrase ?? string.Empty).ToLowerInvariant().Trim();
        str = Regex.Replace(str, @"[^a-z0-9\s-]", "");
        str = Regex.Replace(str, @"\s+", " ").Trim();
        str = Regex.Replace(str, @"[\s-]+", "-");
        str = str.Trim('-');
        return string.IsNullOrEmpty(str) ? "post" : str;
    }

    private int CalculateReadingTime(string htmlContent)
    {
        var plainText = _sanitizer.StripHtml(htmlContent);
        if (string.IsNullOrWhiteSpace(plainText)) return 1;
        var words = plainText.Split(' ', StringSplitOptions.RemoveEmptyEntries).Length;
        return Math.Max(1, (int)Math.Ceiling(words / 200.0));
    }
}

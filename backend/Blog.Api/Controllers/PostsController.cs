using System.Security.Claims;
using Blog.Core.DTOs;
using Blog.Core.Entities;
using Blog.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Blog.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PostsController : ControllerBase
{
    private readonly IPostRepository _postRepository;
    private readonly ICategoryRepository _categoryRepository;

    public PostsController(IPostRepository postRepository, ICategoryRepository categoryRepository)
    {
        _postRepository = postRepository;
        _categoryRepository = categoryRepository;
    }

    [HttpGet]
    public async Task<ActionResult<PagedResult<PostListDto>>> GetPosts(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 9,
        [FromQuery] string? category = null,
        [FromQuery] string? tag = null,
        [FromQuery] string? search = null,
        [FromQuery] string? sort = null,
        [FromQuery] string? status = null,
        [FromQuery] bool mine = false)
    {
        bool isAdminOrEditor = User.IsInRole(AppRoles.Admin) || User.IsInRole(AppRoles.Editor);
        bool isAuthor = User.IsInRole(AppRoles.Author);
        int? currentUserId = GetCurrentUserId();

        bool includeDrafts = isAdminOrEditor || (mine && isAuthor && currentUserId.HasValue);
        int? authorFilter = mine && currentUserId.HasValue && !isAdminOrEditor ? currentUserId : null;

        var result = await _postRepository.GetPostsAsync(
            page,
            pageSize,
            category,
            tag,
            search,
            includeDrafts: includeDrafts,
            sort: sort,
            status: includeDrafts ? status : null,
            authorIdFilter: authorFilter);
        return Ok(result);
    }

    [HttpGet("featured")]
    public async Task<ActionResult<IEnumerable<PostListDto>>> GetFeaturedPosts([FromQuery] int count = 5)
    {
        var result = await _postRepository.GetFeaturedPostsAsync(count);
        return Ok(result);
    }

    [HttpGet("tags")]
    [ResponseCache(Duration = 60)]
    public async Task<ActionResult<IEnumerable<TagDto>>> GetTags()
    {
        var result = await _postRepository.GetAllTagsAsync();
        return Ok(result);
    }

    [HttpGet("{slug}/related")]
    public async Task<ActionResult<IEnumerable<PostListDto>>> GetRelatedPosts(string slug, [FromQuery] int count = 3)
    {
        var source = await _postRepository.GetPostBySlugAsync(slug);
        if (source == null || !CanViewPost(source))
        {
            return NotFound(new { message = "Post not found" });
        }

        var result = await _postRepository.GetRelatedPostsAsync(slug, count);
        return Ok(result);
    }

    [HttpGet("{slug}")]
    public async Task<ActionResult<PostDto>> GetPostBySlug(string slug)
    {
        var post = await _postRepository.GetPostBySlugAsync(slug, includeUnapprovedComments: false);
        if (post == null || !CanViewPost(post))
        {
            return NotFound(new { message = "Post not found" });
        }

        bool isStaff = User.IsInRole(AppRoles.Admin) || User.IsInRole(AppRoles.Editor) || User.IsInRole(AppRoles.Author);
        if (post.IsPublished && !post.IsScheduled && !isStaff)
        {
            await _postRepository.IncrementViewCountAsync(post.Id);
            post.ViewCount++;
        }

        return Ok(post);
    }

    [HttpGet("id/{id:int}")]
    [Authorize(Roles = AppRoles.AnyStaff)]
    public async Task<ActionResult<PostDto>> GetPostById(int id)
    {
        var post = await _postRepository.GetPostByIdAsync(id, includeUnapprovedComments: true);
        if (post == null) return NotFound(new { message = "Post not found" });
        if (!CanManagePost(post.AuthorId)) return Forbid();
        return Ok(post);
    }

    [HttpPost]
    [Authorize(Roles = AppRoles.AnyStaff)]
    public async Task<ActionResult<PostDto>> CreatePost([FromBody] CreatePostDto dto)
    {
        if (!await _categoryRepository.ExistsAsync(dto.CategoryId))
        {
            return BadRequest(new { message = "Selected category does not exist." });
        }

        var authorId = GetCurrentUserId();
        if (!authorId.HasValue) return Unauthorized();

        var post = await _postRepository.CreatePostAsync(dto, authorId.Value);
        var createdDto = await _postRepository.GetPostByIdAsync(post.Id, includeUnapprovedComments: true);
        return CreatedAtAction(nameof(GetPostById), new { id = post.Id }, createdDto);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = AppRoles.AnyStaff)]
    public async Task<ActionResult<PostDto>> UpdatePost(int id, [FromBody] UpdatePostDto dto)
    {
        if (id != dto.Id) return BadRequest(new { message = "ID mismatch" });

        var existing = await _postRepository.GetPostByIdAsync(id, includeUnapprovedComments: true);
        if (existing == null) return NotFound(new { message = "Post not found" });
        if (!CanManagePost(existing.AuthorId)) return Forbid();

        if (!await _categoryRepository.ExistsAsync(dto.CategoryId))
        {
            return BadRequest(new { message = "Selected category does not exist." });
        }

        var editorUserId = GetCurrentUserId();
        if (!editorUserId.HasValue) return Unauthorized();

        await _postRepository.UpdatePostAsync(dto, editorUserId.Value);
        var resultDto = await _postRepository.GetPostByIdAsync(id, includeUnapprovedComments: true);
        return Ok(resultDto);
    }

    [HttpPatch("{id:int}/publish")]
    [Authorize(Roles = AppRoles.AnyStaff)]
    public async Task<IActionResult> SetPublishStatus(int id, [FromBody] TogglePublishDto dto)
    {
        var existing = await _postRepository.GetPostByIdAsync(id, includeUnapprovedComments: true);
        if (existing == null) return NotFound(new { message = "Post not found" });
        if (!CanManagePost(existing.AuthorId)) return Forbid();

        await _postRepository.SetPublishStatusAsync(id, dto.IsPublished);
        return Ok(new { id, dto.IsPublished });
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = AppRoles.AnyStaff)]
    public async Task<IActionResult> DeletePost(int id)
    {
        var existing = await _postRepository.GetPostByIdAsync(id, includeUnapprovedComments: true);
        if (existing == null) return NotFound(new { message = "Post not found" });
        if (!CanManagePost(existing.AuthorId)) return Forbid();

        await _postRepository.DeletePostAsync(id);
        return NoContent();
    }

    [HttpGet("{id:int}/revisions")]
    [Authorize(Roles = AppRoles.AnyStaff)]
    public async Task<ActionResult<IEnumerable<PostRevisionDto>>> GetRevisions(int id)
    {
        var existing = await _postRepository.GetPostByIdAsync(id, includeUnapprovedComments: true);
        if (existing == null) return NotFound(new { message = "Post not found" });
        if (!CanManagePost(existing.AuthorId)) return Forbid();

        var revisions = await _postRepository.GetRevisionsAsync(id);
        return Ok(revisions);
    }

    [HttpPost("{id:int}/revisions/{revisionId:int}/restore")]
    [Authorize(Roles = AppRoles.AnyStaff)]
    public async Task<ActionResult<PostDto>> RestoreRevision(int id, int revisionId)
    {
        var existing = await _postRepository.GetPostByIdAsync(id, includeUnapprovedComments: true);
        if (existing == null) return NotFound(new { message = "Post not found" });
        if (!CanManagePost(existing.AuthorId)) return Forbid();

        var editorUserId = GetCurrentUserId();
        if (!editorUserId.HasValue) return Unauthorized();

        var restored = await _postRepository.RestoreRevisionAsync(id, revisionId, editorUserId.Value);
        if (restored == null) return NotFound(new { message = "Revision not found" });
        return Ok(restored);
    }

    [HttpPost("{id:int}/comments")]
    [EnableRateLimiting("public-write")]
    public async Task<ActionResult<CommentDto>> AddComment(int id, [FromBody] CreateCommentDto dto)
    {
        if (id != dto.PostId) return BadRequest(new { message = "Post ID mismatch" });

        var post = await _postRepository.GetPostByIdAsync(id, includeUnapprovedComments: false);
        if (post == null || !post.IsPublished || post.IsScheduled)
        {
            return NotFound(new { message = "Post not found" });
        }

        var comment = await _postRepository.AddCommentAsync(dto, autoApprove: false);
        return StatusCode(StatusCodes.Status201Created, comment);
    }

    private int? GetCurrentUserId()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return int.TryParse(claim, out var id) ? id : null;
    }

    private bool CanManagePost(int authorId)
    {
        if (User.IsInRole(AppRoles.Admin) || User.IsInRole(AppRoles.Editor)) return true;
        var currentUserId = GetCurrentUserId();
        return User.IsInRole(AppRoles.Author) && currentUserId.HasValue && currentUserId.Value == authorId;
    }

    private bool CanViewPost(PostDto post)
    {
        if (post.IsPublished && !post.IsScheduled) return true;
        return CanManagePost(post.AuthorId);
    }
}

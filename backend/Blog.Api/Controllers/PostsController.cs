using System.Security.Claims;
using Blog.Core.DTOs;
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
        [FromQuery] string? status = null)
    {
        bool isAdmin = User.IsInRole("Admin");
        var result = await _postRepository.GetPostsAsync(
            page,
            pageSize,
            category,
            tag,
            search,
            includeDrafts: isAdmin,
            sort: sort,
            status: isAdmin ? status : null);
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
        if (source == null || (!source.IsPublished && !User.IsInRole("Admin")))
        {
            return NotFound(new { message = "Post not found" });
        }

        var result = await _postRepository.GetRelatedPostsAsync(slug, count);
        return Ok(result);
    }

    [HttpGet("{slug}")]
    public async Task<ActionResult<PostDto>> GetPostBySlug(string slug)
    {
        bool isAdmin = User.IsInRole("Admin");
        var post = await _postRepository.GetPostBySlugAsync(slug, includeUnapprovedComments: false);
        if (post == null || (!post.IsPublished && !isAdmin))
        {
            return NotFound(new { message = "Post not found" });
        }

        if (post.IsPublished && !isAdmin)
        {
            await _postRepository.IncrementViewCountAsync(post.Id);
            post.ViewCount++;
        }

        return Ok(post);
    }

    [HttpGet("id/{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<PostDto>> GetPostById(int id)
    {
        var post = await _postRepository.GetPostByIdAsync(id, includeUnapprovedComments: true);
        if (post == null) return NotFound(new { message = "Post not found" });
        return Ok(post);
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<PostDto>> CreatePost([FromBody] CreatePostDto dto)
    {
        if (!await _categoryRepository.ExistsAsync(dto.CategoryId))
        {
            return BadRequest(new { message = "Selected category does not exist." });
        }

        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (!int.TryParse(userIdClaim, out var authorId))
        {
            return Unauthorized();
        }

        var post = await _postRepository.CreatePostAsync(dto, authorId);
        var createdDto = await _postRepository.GetPostByIdAsync(post.Id, includeUnapprovedComments: true);
        return CreatedAtAction(nameof(GetPostById), new { id = post.Id }, createdDto);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<PostDto>> UpdatePost(int id, [FromBody] UpdatePostDto dto)
    {
        if (id != dto.Id) return BadRequest(new { message = "ID mismatch" });
        if (!await _categoryRepository.ExistsAsync(dto.CategoryId))
        {
            return BadRequest(new { message = "Selected category does not exist." });
        }

        var updated = await _postRepository.UpdatePostAsync(dto);
        if (updated == null) return NotFound(new { message = "Post not found" });

        var resultDto = await _postRepository.GetPostByIdAsync(id, includeUnapprovedComments: true);
        return Ok(resultDto);
    }

    [HttpPatch("{id:int}/publish")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> SetPublishStatus(int id, [FromBody] TogglePublishDto dto)
    {
        var success = await _postRepository.SetPublishStatusAsync(id, dto.IsPublished);
        if (!success) return NotFound(new { message = "Post not found" });
        return Ok(new { id, dto.IsPublished });
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeletePost(int id)
    {
        var success = await _postRepository.DeletePostAsync(id);
        if (!success) return NotFound(new { message = "Post not found" });
        return NoContent();
    }

    [HttpPost("{id:int}/comments")]
    [EnableRateLimiting("public-write")]
    public async Task<ActionResult<CommentDto>> AddComment(int id, [FromBody] CreateCommentDto dto)
    {
        if (id != dto.PostId) return BadRequest(new { message = "Post ID mismatch" });

        var post = await _postRepository.GetPostByIdAsync(id, includeUnapprovedComments: false);
        if (post == null || !post.IsPublished)
        {
            return NotFound(new { message = "Post not found" });
        }

        var comment = await _postRepository.AddCommentAsync(dto, autoApprove: false);
        return StatusCode(StatusCodes.Status201Created, comment);
    }
}

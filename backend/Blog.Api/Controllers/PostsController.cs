using Blog.Core.DTOs;
using Blog.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace Blog.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PostsController : ControllerBase
{
    private readonly IPostRepository _postRepository;

    public PostsController(IPostRepository postRepository)
    {
        _postRepository = postRepository;
    }

    [HttpGet]
    public async Task<ActionResult<PagedResult<PostListDto>>> GetPosts(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 9,
        [FromQuery] string? category = null,
        [FromQuery] string? tag = null,
        [FromQuery] string? search = null)
    {
        bool includeDrafts = User.IsInRole("Admin");
        var result = await _postRepository.GetPostsAsync(page, pageSize, category, tag, search, includeDrafts);
        return Ok(result);
    }

    [HttpGet("featured")]
    public async Task<ActionResult<IEnumerable<PostListDto>>> GetFeaturedPosts([FromQuery] int count = 5)
    {
        var result = await _postRepository.GetFeaturedPostsAsync(count);
        return Ok(result);
    }

    [HttpGet("tags")]
    public async Task<ActionResult<IEnumerable<TagDto>>> GetTags()
    {
        var result = await _postRepository.GetAllTagsAsync();
        return Ok(result);
    }

    [HttpGet("{slug}")]
    public async Task<ActionResult<PostDto>> GetPostBySlug(string slug)
    {
        var post = await _postRepository.GetPostBySlugAsync(slug);
        if (post == null) return NotFound(new { message = "Post not found" });

        // Increment view count in background
        _ = _postRepository.IncrementViewCountAsync(post.Id);

        return Ok(post);
    }

    [HttpGet("id/{id:int}")]
    public async Task<ActionResult<PostDto>> GetPostById(int id)
    {
        var post = await _postRepository.GetPostByIdAsync(id);
        if (post == null) return NotFound(new { message = "Post not found" });
        return Ok(post);
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<PostDto>> CreatePost([FromBody] CreatePostDto dto)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);

        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        int authorId = int.TryParse(userIdClaim, out var id) ? id : 1;

        var post = await _postRepository.CreatePostAsync(dto, authorId);
        var createdDto = await _postRepository.GetPostByIdAsync(post.Id);
        return CreatedAtAction(nameof(GetPostById), new { id = post.Id }, createdDto);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<PostDto>> UpdatePost(int id, [FromBody] UpdatePostDto dto)
    {
        if (id != dto.Id) return BadRequest(new { message = "ID mismatch" });

        var updated = await _postRepository.UpdatePostAsync(dto);
        if (updated == null) return NotFound(new { message = "Post not found" });

        var resultDto = await _postRepository.GetPostByIdAsync(id);
        return Ok(resultDto);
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
    public async Task<ActionResult<CommentDto>> AddComment(int id, [FromBody] CreateCommentDto dto)
    {
        if (id != dto.PostId) return BadRequest(new { message = "Post ID mismatch" });

        var comment = await _postRepository.AddCommentAsync(dto);
        return Ok(comment);
    }
}

using Blog.Core.DTOs;
using Blog.Core.Entities;
using Blog.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Blog.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = AppRoles.AdminOrEditor)]
public class CommentsController : ControllerBase
{
    private readonly IPostRepository _postRepository;

    public CommentsController(IPostRepository postRepository)
    {
        _postRepository = postRepository;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<AdminCommentDto>>> GetComments([FromQuery] string? status = null)
    {
        var comments = await _postRepository.GetCommentsAsync(status);
        return Ok(comments);
    }

    [HttpPut("{id:int}/approve")]
    public async Task<IActionResult> ApproveComment(int id)
    {
        var success = await _postRepository.SetCommentApprovalAsync(id, true);
        if (!success) return NotFound(new { message = "Comment not found" });
        return Ok(new { id, isApproved = true });
    }

    [HttpPut("{id:int}/reject")]
    public async Task<IActionResult> RejectComment(int id)
    {
        var success = await _postRepository.SetCommentApprovalAsync(id, false);
        if (!success) return NotFound(new { message = "Comment not found" });
        return Ok(new { id, isApproved = false });
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteComment(int id)
    {
        var success = await _postRepository.DeleteCommentAsync(id);
        if (!success) return NotFound(new { message = "Comment not found" });
        return NoContent();
    }
}

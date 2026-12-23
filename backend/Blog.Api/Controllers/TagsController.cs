using Blog.Core.DTOs;
using Blog.Core.Entities;
using Blog.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Blog.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class TagsController : ControllerBase
{
    private readonly IPostRepository _postRepository;

    public TagsController(IPostRepository postRepository)
    {
        _postRepository = postRepository;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<TagDto>>> GetTags()
    {
        var result = await _postRepository.GetAllTagsAsync();
        return Ok(result);
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = AppRoles.AdminOrEditor)]
    public async Task<IActionResult> DeleteTag(int id)
    {
        var success = await _postRepository.DeleteTagAsync(id);
        if (!success) return NotFound(new { message = "Tag not found" });
        return NoContent();
    }
}

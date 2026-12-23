using Blog.Core.DTOs;
using Blog.Core.Entities;
using Blog.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Blog.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = AppRoles.AdminOrEditor)]
public class DashboardController : ControllerBase
{
    private readonly IPostRepository _postRepository;

    public DashboardController(IPostRepository postRepository)
    {
        _postRepository = postRepository;
    }

    [HttpGet("stats")]
    public async Task<ActionResult<DashboardStatsDto>> GetStats()
    {
        var stats = await _postRepository.GetDashboardStatsAsync();
        return Ok(stats);
    }
}

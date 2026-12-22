using Blog.Core.DTOs;
using Blog.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Blog.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class NewsletterController : ControllerBase
{
    private readonly INewsletterRepository _newsletterRepository;

    public NewsletterController(INewsletterRepository newsletterRepository)
    {
        _newsletterRepository = newsletterRepository;
    }

    [HttpPost("subscribe")]
    [EnableRateLimiting("public-write")]
    public async Task<ActionResult<NewsletterSubscribeResultDto>> Subscribe([FromBody] NewsletterSubscribeDto dto)
    {
        var result = await _newsletterRepository.SubscribeAsync(dto.Email);
        return Ok(result);
    }

    [HttpGet("subscribers")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<IEnumerable<NewsletterSubscriberDto>>> GetSubscribers()
    {
        var subscribers = await _newsletterRepository.GetAllSubscribersAsync();
        return Ok(subscribers);
    }

    [HttpDelete("subscribers/{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteSubscriber(int id)
    {
        var success = await _newsletterRepository.DeleteSubscriberAsync(id);
        if (!success) return NotFound(new { message = "Subscriber not found" });
        return NoContent();
    }
}

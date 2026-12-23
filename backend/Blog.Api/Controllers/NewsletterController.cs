using Blog.Core.DTOs;
using Blog.Core.Entities;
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
    private readonly IEmailService _emailService;
    private readonly ILogger<NewsletterController> _logger;

    public NewsletterController(
        INewsletterRepository newsletterRepository,
        IEmailService emailService,
        ILogger<NewsletterController> logger)
    {
        _newsletterRepository = newsletterRepository;
        _emailService = emailService;
        _logger = logger;
    }

    [HttpPost("subscribe")]
    [EnableRateLimiting("public-write")]
    public async Task<ActionResult<NewsletterSubscribeResultDto>> Subscribe([FromBody] NewsletterSubscribeDto dto)
    {
        var result = await _newsletterRepository.SubscribeAsync(dto.Email);

        if (!result.AlreadySubscribed)
        {
            try
            {
                await _emailService.SendEmailAsync(
                    dto.Email.Trim().ToLowerInvariant(),
                    "Welcome to TechPulse!",
                    "<p>Thanks for subscribing to TechPulse. You'll receive our next technical digest in your inbox.</p>");
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to send newsletter welcome email to {Email}.", dto.Email);
            }
        }

        return Ok(result);
    }

    [HttpGet("subscribers")]
    [Authorize(Roles = AppRoles.Admin)]
    public async Task<ActionResult<IEnumerable<NewsletterSubscriberDto>>> GetSubscribers()
    {
        var subscribers = await _newsletterRepository.GetAllSubscribersAsync();
        return Ok(subscribers);
    }

    [HttpDelete("subscribers/{id:int}")]
    [Authorize(Roles = AppRoles.Admin)]
    public async Task<IActionResult> DeleteSubscriber(int id)
    {
        var success = await _newsletterRepository.DeleteSubscriberAsync(id);
        if (!success) return NotFound(new { message = "Subscriber not found" });
        return NoContent();
    }
}

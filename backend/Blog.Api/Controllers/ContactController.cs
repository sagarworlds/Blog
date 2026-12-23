using System.Net;
using Blog.Core.DTOs;
using Blog.Core.Entities;
using Blog.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Blog.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ContactController : ControllerBase
{
    private readonly IContactRepository _contactRepository;
    private readonly IEmailService _emailService;
    private readonly IConfiguration _configuration;
    private readonly ILogger<ContactController> _logger;

    public ContactController(
        IContactRepository contactRepository,
        IEmailService emailService,
        IConfiguration configuration,
        ILogger<ContactController> logger)
    {
        _contactRepository = contactRepository;
        _emailService = emailService;
        _configuration = configuration;
        _logger = logger;
    }

    [HttpPost]
    [EnableRateLimiting("public-write")]
    public async Task<ActionResult<ContactMessageDto>> SubmitContactForm([FromBody] ContactFormDto dto)
    {
        var result = await _contactRepository.AddMessageAsync(dto);

        var notifyTo = _configuration["Email:AdminNotificationTo"];
        if (!string.IsNullOrWhiteSpace(notifyTo))
        {
            try
            {
                var body = $"""
                    <h3>New Contact Inquiry</h3>
                    <p><strong>From:</strong> {WebUtility.HtmlEncode(result.Name)} ({WebUtility.HtmlEncode(result.Email)})</p>
                    <p><strong>Subject:</strong> {WebUtility.HtmlEncode(result.Subject)}</p>
                    <p>{WebUtility.HtmlEncode(result.Message)}</p>
                    """;
                await _emailService.SendEmailAsync(notifyTo, $"[TechPulse Contact] {result.Subject}", body);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to send contact notification email for message {MessageId}.", result.Id);
            }
        }

        return StatusCode(StatusCodes.Status201Created, result);
    }

    [HttpGet]
    [Authorize(Roles = AppRoles.AdminOrEditor)]
    public async Task<ActionResult<IEnumerable<ContactMessageDto>>> GetMessages()
    {
        var messages = await _contactRepository.GetAllMessagesAsync();
        return Ok(messages);
    }

    [HttpPut("{id:int}/read")]
    [Authorize(Roles = AppRoles.AdminOrEditor)]
    public async Task<IActionResult> MarkAsRead(int id)
    {
        var success = await _contactRepository.MarkAsReadAsync(id);
        if (!success) return NotFound(new { message = "Message not found" });
        return Ok(new { id, isRead = true });
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = AppRoles.AdminOrEditor)]
    public async Task<IActionResult> DeleteMessage(int id)
    {
        var success = await _contactRepository.DeleteMessageAsync(id);
        if (!success) return NotFound(new { message = "Message not found" });
        return NoContent();
    }
}

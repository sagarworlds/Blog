using Blog.Core.DTOs;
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

    public ContactController(IContactRepository contactRepository)
    {
        _contactRepository = contactRepository;
    }

    [HttpPost]
    [EnableRateLimiting("public-write")]
    public async Task<ActionResult<ContactMessageDto>> SubmitContactForm([FromBody] ContactFormDto dto)
    {
        var result = await _contactRepository.AddMessageAsync(dto);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<IEnumerable<ContactMessageDto>>> GetMessages()
    {
        var messages = await _contactRepository.GetAllMessagesAsync();
        return Ok(messages);
    }

    [HttpPut("{id:int}/read")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> MarkAsRead(int id)
    {
        var success = await _contactRepository.MarkAsReadAsync(id);
        if (!success) return NotFound(new { message = "Message not found" });
        return Ok(new { id, isRead = true });
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteMessage(int id)
    {
        var success = await _contactRepository.DeleteMessageAsync(id);
        if (!success) return NotFound(new { message = "Message not found" });
        return NoContent();
    }
}

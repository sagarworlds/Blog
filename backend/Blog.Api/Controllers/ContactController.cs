using Blog.Core.DTOs;
using Blog.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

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
    public async Task<ActionResult<ContactMessageDto>> SubmitContactForm([FromBody] ContactFormDto dto)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);

        var result = await _contactRepository.AddMessageAsync(dto);
        return Ok(result);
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
        if (!success) return NotFound();
        return Ok();
    }
}

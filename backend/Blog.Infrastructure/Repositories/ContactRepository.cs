using Blog.Core.DTOs;
using Blog.Core.Entities;
using Blog.Core.Interfaces;
using Blog.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Blog.Infrastructure.Repositories;

public class ContactRepository : IContactRepository
{
    private readonly BlogDbContext _context;

    public ContactRepository(BlogDbContext context)
    {
        _context = context;
    }

    public async Task<ContactMessageDto> AddMessageAsync(ContactFormDto dto)
    {
        var message = new ContactMessage
        {
            Name = dto.Name.Trim(),
            Email = dto.Email.Trim().ToLowerInvariant(),
            Subject = dto.Subject.Trim(),
            Message = dto.Message.Trim(),
            CreatedAt = DateTime.UtcNow,
            IsRead = false
        };

        _context.ContactMessages.Add(message);
        await _context.SaveChangesAsync();

        return new ContactMessageDto
        {
            Id = message.Id,
            Name = message.Name,
            Email = message.Email,
            Subject = message.Subject,
            Message = message.Message,
            CreatedAt = message.CreatedAt,
            IsRead = message.IsRead
        };
    }

    public async Task<IEnumerable<ContactMessageDto>> GetAllMessagesAsync()
    {
        return await _context.ContactMessages
            .AsNoTracking()
            .OrderByDescending(m => m.CreatedAt)
            .Select(m => new ContactMessageDto
            {
                Id = m.Id,
                Name = m.Name,
                Email = m.Email,
                Subject = m.Subject,
                Message = m.Message,
                CreatedAt = m.CreatedAt,
                IsRead = m.IsRead
            })
            .ToListAsync();
    }

    public async Task<bool> MarkAsReadAsync(int id)
    {
        var message = await _context.ContactMessages.FindAsync(id);
        if (message == null) return false;

        message.IsRead = true;
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DeleteMessageAsync(int id)
    {
        var message = await _context.ContactMessages.FindAsync(id);
        if (message == null) return false;

        _context.ContactMessages.Remove(message);
        await _context.SaveChangesAsync();
        return true;
    }
}

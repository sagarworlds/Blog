using Blog.Core.DTOs;
using Blog.Core.Entities;
using Blog.Core.Interfaces;
using Blog.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Blog.Infrastructure.Repositories;

public class NewsletterRepository : INewsletterRepository
{
    private readonly BlogDbContext _context;

    public NewsletterRepository(BlogDbContext context)
    {
        _context = context;
    }

    public async Task<NewsletterSubscribeResultDto> SubscribeAsync(string email)
    {
        var normalized = email.Trim().ToLowerInvariant();
        var existing = await _context.NewsletterSubscribers
            .FirstOrDefaultAsync(s => s.Email == normalized);

        if (existing != null)
        {
            if (!existing.IsActive)
            {
                existing.IsActive = true;
                existing.SubscribedAt = DateTime.UtcNow;
                await _context.SaveChangesAsync();
                return new NewsletterSubscribeResultDto
                {
                    AlreadySubscribed = false,
                    Message = "Welcome back! Your newsletter subscription has been reactivated."
                };
            }

            return new NewsletterSubscribeResultDto
            {
                AlreadySubscribed = true,
                Message = "You're already subscribed to TechPulse updates."
            };
        }

        _context.NewsletterSubscribers.Add(new NewsletterSubscriber
        {
            Email = normalized,
            SubscribedAt = DateTime.UtcNow,
            IsActive = true
        });
        await _context.SaveChangesAsync();

        return new NewsletterSubscribeResultDto
        {
            AlreadySubscribed = false,
            Message = "Thanks for subscribing! You'll receive our next technical digest."
        };
    }

    public async Task<IEnumerable<NewsletterSubscriberDto>> GetAllSubscribersAsync()
    {
        return await _context.NewsletterSubscribers
            .AsNoTracking()
            .OrderByDescending(s => s.SubscribedAt)
            .Select(s => new NewsletterSubscriberDto
            {
                Id = s.Id,
                Email = s.Email,
                SubscribedAt = s.SubscribedAt,
                IsActive = s.IsActive
            })
            .ToListAsync();
    }

    public async Task<bool> DeleteSubscriberAsync(int id)
    {
        var sub = await _context.NewsletterSubscribers.FindAsync(id);
        if (sub == null) return false;

        _context.NewsletterSubscribers.Remove(sub);
        await _context.SaveChangesAsync();
        return true;
    }
}

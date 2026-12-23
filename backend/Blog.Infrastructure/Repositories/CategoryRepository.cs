using System.Text.RegularExpressions;
using Blog.Core.DTOs;
using Blog.Core.Entities;
using Blog.Core.Interfaces;
using Blog.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Blog.Infrastructure.Repositories;

public class CategoryRepository : ICategoryRepository
{
    private readonly BlogDbContext _context;

    public CategoryRepository(BlogDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<CategoryDto>> GetAllCategoriesAsync()
    {
        var now = DateTime.UtcNow;
        return await _context.Categories
            .AsNoTracking()
            .OrderBy(c => c.Name)
            .Select(c => new CategoryDto
            {
                Id = c.Id,
                Name = c.Name,
                Slug = c.Slug,
                Description = c.Description,
                ColorCode = c.ColorCode,
                Icon = c.Icon,
                PostCount = c.Posts.Count(p => p.IsPublished && (!p.PublishedAt.HasValue || p.PublishedAt <= now))
            })
            .ToListAsync();
    }

    public async Task<CategoryDto?> GetCategoryBySlugAsync(string slug)
    {
        var normalized = slug.Trim().ToLowerInvariant();
        return await _context.Categories
            .AsNoTracking()
            .Where(c => c.Slug == normalized)
            .Select(c => new CategoryDto
            {
                Id = c.Id,
                Name = c.Name,
                Slug = c.Slug,
                Description = c.Description,
                ColorCode = c.ColorCode,
                Icon = c.Icon,
                PostCount = c.Posts.Count(p => p.IsPublished)
            })
            .FirstOrDefaultAsync();
    }

    public Task<bool> ExistsAsync(int id)
    {
        return _context.Categories.AnyAsync(c => c.Id == id);
    }

    public async Task<Category> CreateCategoryAsync(CreateCategoryDto dto)
    {
        var slug = await GenerateUniqueSlugAsync(dto.Name);
        var category = new Category
        {
            Name = dto.Name.Trim(),
            Slug = slug,
            Description = dto.Description?.Trim(),
            ColorCode = dto.ColorCode,
            Icon = dto.Icon.Trim().ToLowerInvariant()
        };

        _context.Categories.Add(category);
        await _context.SaveChangesAsync();
        return category;
    }

    public async Task<Category?> UpdateCategoryAsync(int id, CreateCategoryDto dto)
    {
        var category = await _context.Categories.FindAsync(id);
        if (category == null) return null;

        category.Name = dto.Name.Trim();
        category.Slug = await GenerateUniqueSlugAsync(dto.Name, excludeId: id);
        category.Description = dto.Description?.Trim();
        category.ColorCode = dto.ColorCode;
        category.Icon = dto.Icon.Trim().ToLowerInvariant();

        await _context.SaveChangesAsync();
        return category;
    }

    public async Task<DeleteCategoryResult> DeleteCategoryAsync(int id)
    {
        var category = await _context.Categories.FindAsync(id);
        if (category == null) return DeleteCategoryResult.NotFound;

        bool hasPosts = await _context.Posts.AnyAsync(p => p.CategoryId == id);
        if (hasPosts) return DeleteCategoryResult.HasPosts;

        _context.Categories.Remove(category);
        await _context.SaveChangesAsync();
        return DeleteCategoryResult.Deleted;
    }

    private async Task<string> GenerateUniqueSlugAsync(string name, int? excludeId = null)
    {
        string baseSlug = (name ?? string.Empty).ToLowerInvariant().Trim();
        baseSlug = Regex.Replace(baseSlug, @"[^a-z0-9\s-]", "");
        baseSlug = Regex.Replace(baseSlug, @"\s+", " ").Trim();
        baseSlug = Regex.Replace(baseSlug, @"[\s-]+", "-").Trim('-');
        if (string.IsNullOrEmpty(baseSlug)) baseSlug = "category";

        var candidate = baseSlug;
        var suffix = 2;
        while (await _context.Categories.AnyAsync(c => c.Slug == candidate && (!excludeId.HasValue || c.Id != excludeId.Value)))
        {
            candidate = $"{baseSlug}-{suffix}";
            suffix++;
        }

        return candidate;
    }
}

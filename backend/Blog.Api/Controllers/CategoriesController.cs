using Blog.Core.DTOs;
using Blog.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Blog.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CategoriesController : ControllerBase
{
    private readonly ICategoryRepository _categoryRepository;

    public CategoriesController(ICategoryRepository categoryRepository)
    {
        _categoryRepository = categoryRepository;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<CategoryDto>>> GetCategories()
    {
        var result = await _categoryRepository.GetAllCategoriesAsync();
        return Ok(result);
    }

    [HttpGet("{slug}")]
    public async Task<ActionResult<CategoryDto>> GetCategoryBySlug(string slug)
    {
        var category = await _categoryRepository.GetCategoryBySlugAsync(slug);
        if (category == null) return NotFound(new { message = "Category not found" });
        return Ok(category);
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<CategoryDto>> CreateCategory([FromBody] CreateCategoryDto dto)
    {
        var category = await _categoryRepository.CreateCategoryAsync(dto);
        var created = await _categoryRepository.GetCategoryBySlugAsync(category.Slug);
        return Ok(created);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<CategoryDto>> UpdateCategory(int id, [FromBody] CreateCategoryDto dto)
    {
        var updated = await _categoryRepository.UpdateCategoryAsync(id, dto);
        if (updated == null) return NotFound(new { message = "Category not found" });
        var result = await _categoryRepository.GetCategoryBySlugAsync(updated.Slug);
        return Ok(result);
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteCategory(int id)
    {
        var success = await _categoryRepository.DeleteCategoryAsync(id);
        if (!success) return NotFound(new { message = "Category not found" });
        return NoContent();
    }
}

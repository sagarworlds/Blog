using Blog.Core.DTOs;
using Blog.Core.Entities;

namespace Blog.Core.Interfaces;

public interface IPostRepository
{
    Task<PagedResult<PostListDto>> GetPostsAsync(int page = 1, int pageSize = 10, string? categorySlug = null, string? tagSlug = null, string? searchTerm = null, bool includeDrafts = false);
    Task<PostDto?> GetPostBySlugAsync(string slug);
    Task<PostDto?> GetPostByIdAsync(int id);
    Task<IEnumerable<PostListDto>> GetFeaturedPostsAsync(int count = 5);
    Task<Post> CreatePostAsync(CreatePostDto dto, int authorId);
    Task<Post?> UpdatePostAsync(UpdatePostDto dto);
    Task<bool> DeletePostAsync(int id);
    Task IncrementViewCountAsync(int id);
    Task<CommentDto> AddCommentAsync(CreateCommentDto dto);
    Task<IEnumerable<TagDto>> GetAllTagsAsync();
}

public interface ICategoryRepository
{
    Task<IEnumerable<CategoryDto>> GetAllCategoriesAsync();
    Task<CategoryDto?> GetCategoryBySlugAsync(string slug);
    Task<Category> CreateCategoryAsync(CreateCategoryDto dto);
    Task<Category?> UpdateCategoryAsync(int id, CreateCategoryDto dto);
    Task<bool> DeleteCategoryAsync(int id);
}

public interface IAuthService
{
    Task<AuthResponseDto?> LoginAsync(LoginDto dto);
    Task<User?> GetUserByIdAsync(int id);
}

public interface IContactRepository
{
    Task<ContactMessageDto> AddMessageAsync(ContactFormDto dto);
    Task<IEnumerable<ContactMessageDto>> GetAllMessagesAsync();
    Task<bool> MarkAsReadAsync(int id);
}

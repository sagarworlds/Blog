using Blog.Core.DTOs;
using Blog.Core.Entities;

namespace Blog.Core.Interfaces;

public interface IPostRepository
{
    Task<PagedResult<PostListDto>> GetPostsAsync(
        int page = 1,
        int pageSize = 10,
        string? categorySlug = null,
        string? tagSlug = null,
        string? searchTerm = null,
        bool includeDrafts = false,
        string? sort = null,
        string? status = null,
        int? authorIdFilter = null);
    Task<PostDto?> GetPostBySlugAsync(string slug, bool includeUnapprovedComments = false);
    Task<PostDto?> GetPostByIdAsync(int id, bool includeUnapprovedComments = true);
    Task<IEnumerable<PostListDto>> GetFeaturedPostsAsync(int count = 5);
    Task<IEnumerable<PostListDto>> GetRelatedPostsAsync(string slug, int count = 3);
    Task<Post> CreatePostAsync(CreatePostDto dto, int authorId);
    Task<Post?> UpdatePostAsync(UpdatePostDto dto, int editorUserId);
    Task<bool> SetPublishStatusAsync(int id, bool isPublished);
    Task<bool> DeletePostAsync(int id);
    Task<IEnumerable<PostRevisionDto>> GetRevisionsAsync(int postId);
    Task<PostDto?> RestoreRevisionAsync(int postId, int revisionId, int editorUserId);
    Task IncrementViewCountAsync(int id);
    Task<CommentDto> AddCommentAsync(CreateCommentDto dto, bool autoApprove = false);
    Task<IEnumerable<AdminCommentDto>> GetCommentsAsync(string? status = null);
    Task<bool> SetCommentApprovalAsync(int id, bool isApproved);
    Task<bool> DeleteCommentAsync(int id);
    Task<IEnumerable<TagDto>> GetAllTagsAsync();
    Task<bool> DeleteTagAsync(int id);
    Task<DashboardStatsDto> GetDashboardStatsAsync();
}

public interface ICategoryRepository
{
    Task<IEnumerable<CategoryDto>> GetAllCategoriesAsync();
    Task<CategoryDto?> GetCategoryBySlugAsync(string slug);
    Task<bool> ExistsAsync(int id);
    Task<Category> CreateCategoryAsync(CreateCategoryDto dto);
    Task<Category?> UpdateCategoryAsync(int id, CreateCategoryDto dto);
    Task<DeleteCategoryResult> DeleteCategoryAsync(int id);
}

public enum DeleteCategoryResult
{
    Deleted,
    NotFound,
    HasPosts
}

public interface IAuthService
{
    Task<AuthResponseDto?> LoginAsync(LoginDto dto);
    Task<AuthResponseDto?> RefreshAsync(string refreshToken);
    Task LogoutAsync(int? userId, string? refreshToken);
    Task RequestPasswordResetAsync(string email);
    Task<(bool Success, string? Error)> ResetPasswordAsync(ResetPasswordDto dto);
    Task<User?> GetUserByIdAsync(int id);
    Task<UserProfileDto?> UpdateProfileAsync(int userId, UpdateProfileDto dto);
    Task<(bool Success, string? Error)> ChangePasswordAsync(int userId, ChangePasswordDto dto);
    Task<IEnumerable<AdminUserDto>> GetAllUsersAsync();
    Task<(AdminUserDto? User, string? Error)> CreateUserAsync(CreateUserDto dto);
    Task<(AdminUserDto? User, string? Error)> UpdateUserAsync(int id, UpdateUserDto dto, int actingUserId);
}

public interface IContactRepository
{
    Task<ContactMessageDto> AddMessageAsync(ContactFormDto dto);
    Task<IEnumerable<ContactMessageDto>> GetAllMessagesAsync();
    Task<bool> MarkAsReadAsync(int id);
    Task<bool> DeleteMessageAsync(int id);
}

public interface INewsletterRepository
{
    Task<NewsletterSubscribeResultDto> SubscribeAsync(string email);
    Task<IEnumerable<NewsletterSubscriberDto>> GetAllSubscribersAsync();
    Task<bool> DeleteSubscriberAsync(int id);
}

public interface IHtmlSanitizerService
{
    string Sanitize(string html);
    string StripHtml(string html);
}

public interface IEmailService
{
    Task SendEmailAsync(string toEmail, string subject, string htmlBody, CancellationToken cancellationToken = default);
}

public interface IMediaStorageService
{
    Task<UploadResultDto> SaveImageAsync(Stream content, string extension, string contentType, long length, CancellationToken cancellationToken = default);
}

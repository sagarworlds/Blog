using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Blog.Core.DTOs;
using Blog.Core.Entities;
using Blog.Core.Interfaces;
using Blog.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;

namespace Blog.Infrastructure.Services;

public class AuthService : IAuthService
{
    private readonly BlogDbContext _context;
    private readonly IConfiguration _configuration;
    private readonly IEmailService _emailService;

    public AuthService(
        BlogDbContext context,
        IConfiguration configuration,
        IEmailService emailService)
    {
        _context = context;
        _configuration = configuration;
        _emailService = emailService;
    }

    public async Task<AuthResponseDto?> LoginAsync(LoginDto dto)
    {
        var email = dto.Email.Trim().ToLowerInvariant();
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == email);
        if (user == null || !user.IsActive) return null;

        if (!BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
        {
            return null;
        }

        return await IssueTokenPairAsync(user);
    }

    public async Task<AuthResponseDto?> RefreshAsync(string refreshToken)
    {
        if (string.IsNullOrWhiteSpace(refreshToken)) return null;

        var hash = HashToken(refreshToken.Trim());
        var stored = await _context.RefreshTokens
            .Include(r => r.User)
            .FirstOrDefaultAsync(r => r.TokenHash == hash);

        if (stored == null || !stored.IsActive || !stored.User.IsActive)
        {
            return null;
        }

        var response = await IssueTokenPairAsync(stored.User, revokeExisting: stored);
        return response;
    }

    public async Task LogoutAsync(int? userId, string? refreshToken)
    {
        if (!string.IsNullOrWhiteSpace(refreshToken))
        {
            var hash = HashToken(refreshToken.Trim());
            var token = await _context.RefreshTokens.FirstOrDefaultAsync(r => r.TokenHash == hash);
            if (token != null && token.RevokedAt == null)
            {
                token.RevokedAt = DateTime.UtcNow;
                await _context.SaveChangesAsync();
            }
            return;
        }

        if (userId.HasValue)
        {
            var activeTokens = await _context.RefreshTokens
                .Where(r => r.UserId == userId.Value && r.RevokedAt == null)
                .ToListAsync();
            var now = DateTime.UtcNow;
            foreach (var t in activeTokens)
            {
                t.RevokedAt = now;
            }
            await _context.SaveChangesAsync();
        }
    }

    public async Task RequestPasswordResetAsync(string email)
    {
        var normalized = email.Trim().ToLowerInvariant();
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == normalized && u.IsActive);
        if (user == null)
        {
            return; // Avoid email enumeration
        }

        var rawToken = GenerateSecureToken();
        var tokenHash = HashToken(rawToken);

        _context.PasswordResetTokens.Add(new PasswordResetToken
        {
            UserId = user.Id,
            TokenHash = tokenHash,
            CreatedAt = DateTime.UtcNow,
            ExpiresAt = DateTime.UtcNow.AddHours(1)
        });
        await _context.SaveChangesAsync();

        var frontendUrl = (_configuration["Site:FrontendUrl"] ?? "http://localhost:4200").TrimEnd('/');
        var resetUrl = $"{frontendUrl}/reset-password?token={Uri.EscapeDataString(rawToken)}";

        var html = $"""
            <p>Hello {System.Net.WebUtility.HtmlEncode(user.FullName)},</p>
            <p>A password reset was requested for your TechPulse account. Click the link below (valid for 1 hour):</p>
            <p><a href="{resetUrl}">Reset your password</a></p>
            <p>If you did not request this, you can safely ignore this email.</p>
            """;
        await _emailService.SendEmailAsync(user.Email, "TechPulse Password Reset", html);
    }

    public async Task<(bool Success, string? Error)> ResetPasswordAsync(ResetPasswordDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Token))
        {
            return (false, "Reset token is required.");
        }

        var hash = HashToken(dto.Token.Trim());
        var token = await _context.PasswordResetTokens
            .Include(t => t.User)
            .FirstOrDefaultAsync(t => t.TokenHash == hash);

        if (token == null || token.UsedAt != null || token.ExpiresAt <= DateTime.UtcNow || !token.User.IsActive)
        {
            return (false, "Reset token is invalid or has expired.");
        }

        token.UsedAt = DateTime.UtcNow;
        token.User.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);

        // Revoke existing refresh tokens after password reset
        var activeTokens = await _context.RefreshTokens
            .Where(r => r.UserId == token.UserId && r.RevokedAt == null)
            .ToListAsync();
        foreach (var rt in activeTokens)
        {
            rt.RevokedAt = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync();
        return (true, null);
    }

    public async Task<User?> GetUserByIdAsync(int id)
    {
        return await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == id && u.IsActive);
    }

    public async Task<UserProfileDto?> UpdateProfileAsync(int userId, UpdateProfileDto dto)
    {
        var user = await _context.Users.FindAsync(userId);
        if (user == null || !user.IsActive) return null;

        user.FullName = dto.FullName.Trim();
        user.Bio = string.IsNullOrWhiteSpace(dto.Bio) ? null : dto.Bio.Trim();
        user.AvatarUrl = string.IsNullOrWhiteSpace(dto.AvatarUrl) ? null : dto.AvatarUrl.Trim();

        await _context.SaveChangesAsync();

        return new UserProfileDto
        {
            Id = user.Id,
            Username = user.Username,
            Email = user.Email,
            Role = user.Role,
            FullName = user.FullName,
            Bio = user.Bio,
            AvatarUrl = user.AvatarUrl
        };
    }

    public async Task<(bool Success, string? Error)> ChangePasswordAsync(int userId, ChangePasswordDto dto)
    {
        var user = await _context.Users.FindAsync(userId);
        if (user == null || !user.IsActive) return (false, "User not found.");

        if (!BCrypt.Net.BCrypt.Verify(dto.CurrentPassword, user.PasswordHash))
        {
            return (false, "Current password is incorrect.");
        }

        if (dto.CurrentPassword == dto.NewPassword)
        {
            return (false, "New password must be different from the current password.");
        }

        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);

        // Revoke existing refresh tokens after password change
        var activeTokens = await _context.RefreshTokens
            .Where(r => r.UserId == userId && r.RevokedAt == null)
            .ToListAsync();
        foreach (var rt in activeTokens)
        {
            rt.RevokedAt = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync();
        return (true, null);
    }

    public async Task<IEnumerable<AdminUserDto>> GetAllUsersAsync()
    {
        return await _context.Users
            .AsNoTracking()
            .OrderBy(u => u.Username)
            .Select(u => new AdminUserDto
            {
                Id = u.Id,
                Username = u.Username,
                Email = u.Email,
                FullName = u.FullName,
                Role = u.Role,
                IsActive = u.IsActive,
                CreatedAt = u.CreatedAt,
                PostCount = u.Posts.Count
            })
            .ToListAsync();
    }

    public async Task<(AdminUserDto? User, string? Error)> CreateUserAsync(CreateUserDto dto)
    {
        if (!AppRoles.IsValid(dto.Role))
        {
            return (null, "Role must be Admin, Editor, or Author.");
        }

        var normalizedEmail = dto.Email.Trim().ToLowerInvariant();
        if (await _context.Users.AnyAsync(u => u.Email.ToLower() == normalizedEmail))
        {
            return (null, "A user with that email already exists.");
        }

        var user = new User
        {
            Username = dto.Username.Trim(),
            Email = normalizedEmail,
            FullName = dto.FullName.Trim(),
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
            Role = AppRoles.Normalize(dto.Role),
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        return (new AdminUserDto
        {
            Id = user.Id,
            Username = user.Username,
            Email = user.Email,
            FullName = user.FullName,
            Role = user.Role,
            IsActive = user.IsActive,
            CreatedAt = user.CreatedAt,
            PostCount = 0
        }, null);
    }

    public async Task<(AdminUserDto? User, string? Error)> UpdateUserAsync(int id, UpdateUserDto dto, int actingUserId)
    {
        if (!AppRoles.IsValid(dto.Role))
        {
            return (null, "Role must be Admin, Editor, or Author.");
        }

        var user = await _context.Users.Include(u => u.Posts).FirstOrDefaultAsync(u => u.Id == id);
        if (user == null) return (null, null);

        if (id == actingUserId && (!dto.IsActive || !dto.Role.Equals(AppRoles.Admin, StringComparison.OrdinalIgnoreCase)))
        {
            return (null, "You cannot deactivate yourself or remove your own Admin role.");
        }

        user.Role = AppRoles.Normalize(dto.Role);
        user.IsActive = dto.IsActive;

        if (!user.IsActive)
        {
            var activeTokens = await _context.RefreshTokens
                .Where(r => r.UserId == id && r.RevokedAt == null)
                .ToListAsync();
            foreach (var rt in activeTokens)
            {
                rt.RevokedAt = DateTime.UtcNow;
            }
        }

        await _context.SaveChangesAsync();

        return (new AdminUserDto
        {
            Id = user.Id,
            Username = user.Username,
            Email = user.Email,
            FullName = user.FullName,
            Role = user.Role,
            IsActive = user.IsActive,
            CreatedAt = user.CreatedAt,
            PostCount = user.Posts.Count
        }, null);
    }

    private async Task<AuthResponseDto> IssueTokenPairAsync(User user, RefreshToken? revokeExisting = null)
    {
        var secretKey = _configuration["Jwt:SecretKey"];
        if (string.IsNullOrWhiteSpace(secretKey) || secretKey.Length < 32)
        {
            throw new InvalidOperationException("Jwt:SecretKey must be configured and at least 32 characters long.");
        }

        var tokenHandler = new JwtSecurityTokenHandler();
        var key = Encoding.UTF8.GetBytes(secretKey);

        var expiryMinutes = int.TryParse(_configuration["Jwt:ExpiryMinutes"], out var parsedMins) && parsedMins > 0
            ? parsedMins
            : 60;
        var expiresAt = DateTime.UtcNow.AddMinutes(expiryMinutes);

        var tokenDescriptor = new SecurityTokenDescriptor
        {
            Subject = new ClaimsIdentity(new[]
            {
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new Claim(ClaimTypes.Name, user.Username),
                new Claim(ClaimTypes.Email, user.Email),
                new Claim(ClaimTypes.Role, user.Role)
            }),
            Expires = expiresAt,
            Issuer = _configuration["Jwt:Issuer"] ?? "BlogApi",
            Audience = _configuration["Jwt:Audience"] ?? "BlogClient",
            SigningCredentials = new SigningCredentials(new SymmetricSecurityKey(key), SecurityAlgorithms.HmacSha256Signature)
        };

        var jwt = tokenHandler.WriteToken(tokenHandler.CreateToken(tokenDescriptor));

        var refreshDays = int.TryParse(_configuration["Jwt:RefreshTokenDays"], out var parsedDays) && parsedDays > 0
            ? parsedDays
            : 7;
        var rawRefreshToken = GenerateSecureToken();
        var refreshTokenHash = HashToken(rawRefreshToken);

        if (revokeExisting != null)
        {
            revokeExisting.RevokedAt = DateTime.UtcNow;
            revokeExisting.ReplacedByTokenHash = refreshTokenHash;
        }

        _context.RefreshTokens.Add(new RefreshToken
        {
            UserId = user.Id,
            TokenHash = refreshTokenHash,
            CreatedAt = DateTime.UtcNow,
            ExpiresAt = DateTime.UtcNow.AddDays(refreshDays)
        });

        await _context.SaveChangesAsync();

        return new AuthResponseDto
        {
            Token = jwt,
            RefreshToken = rawRefreshToken,
            UserId = user.Id,
            Username = user.Username,
            Email = user.Email,
            FullName = user.FullName,
            Bio = user.Bio,
            AvatarUrl = user.AvatarUrl,
            Role = user.Role,
            ExpiresAt = expiresAt
        };
    }

    private static string GenerateSecureToken()
    {
        return Convert.ToBase64String(RandomNumberGenerator.GetBytes(48))
            .Replace("+", "-")
            .Replace("/", "_")
            .TrimEnd('=');
    }

    public static string HashToken(string rawToken)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(rawToken));
        return Convert.ToHexString(bytes);
    }
}

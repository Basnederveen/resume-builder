using Rb.Contracts.Admin;

namespace Rb.Api.Services.Admin;

public interface IAdminUsersService
{
    Task<PagedResult<AdminUserListItemDto>> ListAsync(string? search, int page, int pageSize, CancellationToken ct = default);
    Task<AdminUserDetailDto?> GetAsync(Guid userId, CancellationToken ct = default);

    /// <summary>Applies a signed delta to the user's AI credit balance (clamped at 0). Returns the new balance, or null if the user is missing.</summary>
    Task<int?> AdjustCreditsAsync(Guid userId, int delta, CancellationToken ct = default);
}

using Rb.Contracts.Admin;

namespace Rb.Api.Services.Admin;

public interface IAdminUsersService
{
    Task<PagedResult<AdminUserListItemDto>> ListAsync(string? search, int page, int pageSize, CancellationToken ct = default);
    Task<AdminUserDetailDto?> GetAsync(Guid userId, CancellationToken ct = default);
}

using Rb.Contracts.Admin;

namespace Rb.Api.Services.Admin;

public interface IAdminDashboardService
{
    Task<AdminDashboardStats> GetStatsAsync(CancellationToken ct = default);
}

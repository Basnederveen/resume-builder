using Rb.Contracts.Admin;

namespace Rb.Api.Services.Admin;

public interface IAdminBillingService
{
    Task<AdminBillingOverview> GetOverviewAsync(CancellationToken ct = default);
}

using Rb.Contracts.Admin;

namespace Rb.Api.Services.Admin;

public interface IAdminTemplatesService
{
    Task<IReadOnlyList<AdminTemplateDto>> ListAsync(CancellationToken ct = default);
    Task<AdminTemplateDetailDto?> GetAsync(Guid id, CancellationToken ct = default);

    /// <summary>Creates a new system template (UserId null, IsSystem true).</summary>
    Task<AdminTemplateDetailDto> CreateAsync(AdminTemplateInput input, CancellationToken ct = default);

    /// <summary>Updates a template. Returns null if missing; throws <see cref="InvalidOperationException"/> if it is a read-only built-in.</summary>
    Task<AdminTemplateDetailDto?> UpdateAsync(Guid id, AdminTemplateInput input, CancellationToken ct = default);

    /// <summary>Deletes a template. Returns false if missing; throws <see cref="InvalidOperationException"/> if it is a read-only built-in.</summary>
    Task<bool> DeleteAsync(Guid id, CancellationToken ct = default);

    AdminTemplateValidationResult Validate(AdminTemplateInput input);
    AdminTemplatePreviewResult Preview(AdminTemplateInput input);

    /// <summary>True for the three code-managed templates the seeder re-upserts on every startup.</summary>
    static bool IsBuiltIn(Guid id) =>
        id == Data.SystemTemplates.DefaultId || id == Data.SystemTemplates.ModernId || id == Data.SystemTemplates.MinimalId;
}

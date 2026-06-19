using Rb.Contracts.Ai;

namespace Rb.Core.Ai;

/// High-level resume AI features: assembles context from the user's library, prompts Claude,
/// records per-user usage. Variant-scoped methods return null when the variant isn't the user's
/// (so the controller can map to 404). Implemented in Rb.Data (needs the DbContext).
public interface IAiResumeService
{
    Task<TailorLineResponse?> TailorLineAsync(Guid userId, Guid variantId, TailorLineRequest req, CancellationToken ct = default);
    Task<TailorVariantResponse?> TailorVariantAsync(Guid userId, Guid variantId, CancellationToken ct = default);
    Task<AiChatResponse?> ChatAsync(Guid userId, Guid variantId, AiChatRequest req, CancellationToken ct = default);
    Task<CreateFromJobResponse> CreateVariantFromJobAsync(Guid userId, CreateFromJobRequest req, CancellationToken ct = default);
    Task<AiUsageSummary> GetUsageAsync(Guid userId, CancellationToken ct = default);
    Task<AiUsageDetail> GetUsageDetailAsync(Guid userId, CancellationToken ct = default);
}

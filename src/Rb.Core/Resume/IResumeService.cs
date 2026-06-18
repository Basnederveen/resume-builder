using Rb.Contracts.Resume;

namespace Rb.Core.Resume;

public interface IResumeService
{
    /// Loads a user's variant + library and resolves it. Null if the variant doesn't exist for that user.
    Task<ResolvedResume?> GetResolvedAsync(Guid userId, Guid variantId, CancellationToken ct = default);

    /// Renders the variant to a full HTML document (template + resolved data + theme). Null if not found.
    Task<string?> GetRenderedHtmlAsync(Guid userId, Guid variantId, CancellationToken ct = default);
}

namespace Rb.Core.Ai;

/// Stores each user's own Anthropic API key (BYOK). The plaintext key never leaves the server:
/// it is encrypted at rest and only decrypted server-side to make that user's Claude calls.
/// Implemented in Rb.Api (which owns the encryption + DbContext); consumed by AiResumeService.
public interface IUserAiKeyStore
{
    /// Decrypted key for the user, or null if none is set.
    Task<string?> GetKeyAsync(Guid userId, CancellationToken ct = default);

    /// True if the user has a key set (without decrypting it).
    Task<bool> HasKeyAsync(Guid userId, CancellationToken ct = default);

    /// Encrypts and stores the key, replacing any existing one.
    Task SetKeyAsync(Guid userId, string apiKey, CancellationToken ct = default);

    /// Removes the user's stored key.
    Task ClearKeyAsync(Guid userId, CancellationToken ct = default);
}

/// Thrown when an AI feature is invoked but the user has not set their Anthropic API key.
/// Mapped by AiController to a 409 with code "no_ai_key" so the UI can prompt for a key.
public sealed class MissingAiKeyException() : Exception(
    "No Anthropic API key is set for this user. Add one in account settings to use AI features.");

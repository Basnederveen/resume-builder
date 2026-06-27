namespace Rb.Core.Ai;

/// One conversation turn. Role is "user" or "assistant".
public sealed record ClaudeMessage(string Role, string Content);

/// A completion plus the token usage the call consumed (for per-user logging).
public sealed record ClaudeResult(string Text, int InputTokens, int OutputTokens, string Model);

/// Transport-level wrapper around the Anthropic Messages API. Implemented in Rb.Api
/// (the only project that references the Anthropic SDK) so Rb.Core/Rb.Data stay SDK-agnostic.
public interface IClaudeClient
{
    /// Plain text completion. <paramref name="apiKey"/> is the caller's own Anthropic key (BYOK).
    Task<ClaudeResult> CompleteAsync(string apiKey, string system, IReadOnlyList<ClaudeMessage> messages,
        int maxTokens = 1024, CancellationToken ct = default);

    /// Structured completion. jsonSchema is a JSON-Schema object (as a string); the model is
    /// constrained to emit JSON matching it. The raw JSON is returned in <see cref="ClaudeResult.Text"/>.
    /// <paramref name="apiKey"/> is the caller's own Anthropic key (BYOK).
    Task<ClaudeResult> CompleteJsonAsync(string apiKey, string system, IReadOnlyList<ClaudeMessage> messages,
        string jsonSchema, int maxTokens = 4096, CancellationToken ct = default);
}

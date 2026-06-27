namespace Rb.Core.Entities;

public class User
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // --- AI (bring-your-own-key) ---
    /// <summary>The user's own Anthropic API key, encrypted at rest (Data Protection). Null = not set.</summary>
    public string? AnthropicApiKeyEncrypted { get; set; }
}

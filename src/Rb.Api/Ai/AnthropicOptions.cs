namespace Rb.Api.Ai;

/// Binds the "Anthropic" config section. The ApiKey is a secret — supply it via the
/// Anthropic__ApiKey environment variable (or user-secrets in dev), never in committed config.
public sealed class AnthropicOptions
{
    public const string SectionName = "Anthropic";

    public string ApiKey { get; set; } = string.Empty;
    public string Model { get; set; } = "claude-haiku-4-5";
    public int DefaultMaxTokens { get; set; } = 1024;
    public int StructuredMaxTokens { get; set; } = 4096;
}

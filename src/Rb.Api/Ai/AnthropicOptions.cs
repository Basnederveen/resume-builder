namespace Rb.Api.Ai;

/// Binds the "Anthropic" config section. No API key here — keys are bring-your-own-key, supplied
/// per user in account settings and stored encrypted (see IUserAiKeyStore). This holds only the
/// non-secret model/token defaults.
public sealed class AnthropicOptions
{
    public const string SectionName = "Anthropic";

    public string Model { get; set; } = "claude-haiku-4-5";
    public int DefaultMaxTokens { get; set; } = 1024;
    public int StructuredMaxTokens { get; set; } = 4096;
}

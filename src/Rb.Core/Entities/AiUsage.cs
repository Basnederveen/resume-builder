namespace Rb.Core.Entities;

/// One Claude API call, recorded per user for usage/cost tracking
/// (mirrors the webpage proxy's bassistant_usage table, but scoped to a ResumeBuilder user).
public class AiUsage : OwnedEntity
{
    public string Feature { get; set; } = string.Empty; // "tailor-line" | "tailor-variant" | "chat" | "from-job"
    public string Model { get; set; } = string.Empty;   // e.g. "claude-haiku-4-5"
    public int InputTokens { get; set; }
    public int OutputTokens { get; set; }
    public Guid? VariantId { get; set; }                 // the variant the call related to, if any
}

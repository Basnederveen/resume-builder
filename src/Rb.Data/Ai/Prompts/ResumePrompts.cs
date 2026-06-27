using System.Text;

namespace Rb.Data.Ai.Prompts;

/// Central home for the resume AI prompts. Each task (tailor a line, tailor a whole variant, chat,
/// build-from-job) has its system prompt, optional JSON schema, and a helper that "wraps" the
/// caller's already-extracted context into the user message. AiResumeService gathers the data from
/// the user's library; this file decides the wording — so the whole prompt surface is reviewable and
/// tunable in one place.
public static class ResumePrompts
{
    // ---------------------------------------------------------------- Tailor a single line
    public const string TailorLineSystem =
        "You are an expert resume writer. Rewrite a single resume line so it is concise, " +
        "achievement-oriented, and tailored to the target role and company. Keep it to one line. " +
        "Preserve the facts; do not invent metrics, employers, or dates. " +
        "Return only the rewritten line — no preamble, no surrounding quotes, no leading bullet character.";

    public static string TailorLineUser(string targetLine, string? headline, string text, string? instruction)
    {
        var sb = new StringBuilder()
            .AppendLine(targetLine)
            .AppendLine($"Candidate headline: {(string.IsNullOrWhiteSpace(headline) ? "(none)" : headline)}")
            .AppendLine()
            .AppendLine("Rewrite this resume line:")
            .Append(text);
        if (!string.IsNullOrWhiteSpace(instruction))
            sb.AppendLine().AppendLine().Append("Extra instruction: ").Append(instruction);
        return sb.ToString();
    }

    // ---------------------------------------------------------------- Tailor a variant
    public const string TailorVariantSystem =
        "You are an expert resume writer. You are given the resume lines currently in one variant, " +
        "each with an id, plus the target role and company. Rewrite each line to be concise and " +
        "tailored to the target. Preserve facts; do not invent metrics, employers, or dates. " +
        "Return JSON matching the schema: one entry per input id, echoing the id and giving a one-line suggestion.";

    public const string TailorVariantSchema = """
    {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "items": {
          "type": "array",
          "items": {
            "type": "object",
            "additionalProperties": false,
            "properties": {
              "id": { "type": "string", "format": "uuid" },
              "suggestion": { "type": "string" }
            },
            "required": ["id", "suggestion"]
          }
        }
      },
      "required": ["items"]
    }
    """;

    public static string TailorVariantUser(string targetLine, IEnumerable<(Guid Id, string Text)> lines)
    {
        var sb = new StringBuilder().AppendLine(targetLine).AppendLine().AppendLine("Lines to rewrite:");
        foreach (var l in lines) sb.AppendLine($"- id={l.Id} :: {l.Text}");
        return sb.ToString();
    }

    // ---------------------------------------------------------------- Chat
    public const string ChatSystem =
        "You are a resume coach helping the user improve one specific resume variant. Be concise and " +
        "practical. Suggest concrete wording when useful. Base advice on the variant snapshot below; " +
        "do not invent facts about the candidate.";

    public static string ChatSystemWithSnapshot(string snapshot) =>
        ChatSystem + "\n\n--- Current resume variant ---\n" + snapshot;

    // ---------------------------------------------------------------- Create from a job
    public const string JobSystem =
        "You are a resume-tailoring assistant. Given a job description and the candidate's full content " +
        "library, choose which library items to include and rewrite each included bullet/summary for " +
        "relevance and impact. Use ONLY the candidate's real experience — never invent employers, dates, " +
        "or metrics. Reference items by their exact id. Only set rewrittenText for Bullet and Summary " +
        "items; leave it null for Experience/Project/Education/Skill. Return JSON matching the schema.";

    public const string JobSchema = """
    {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "summary": { "type": ["string", "null"] },
        "headline": { "type": ["string", "null"] },
        "items": {
          "type": "array",
          "items": {
            "type": "object",
            "additionalProperties": false,
            "properties": {
              "itemType": { "type": "string", "enum": ["Experience", "Project", "Education", "Skill", "Bullet", "Summary"] },
              "itemId": { "type": "string", "format": "uuid" },
              "include": { "type": "boolean" },
              "rewrittenText": { "type": ["string", "null"] }
            },
            "required": ["itemType", "itemId", "include", "rewrittenText"]
          }
        }
      },
      "required": ["items", "summary", "headline"]
    }
    """;

    public static string JobUser(string jobDescription, string inventory) =>
        new StringBuilder()
            .AppendLine("JOB DESCRIPTION:").AppendLine(jobDescription).AppendLine()
            .AppendLine("CANDIDATE LIBRARY (reference items by id):").Append(inventory)
            .ToString();
}

using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Rb.Contracts.Ai;
using Rb.Contracts.Resume;
using Rb.Core.Ai;
using Rb.Core.Entities;
using Rb.Core.Resume;

namespace Rb.Data.Ai;

/// Assembles resume context from the user's library, prompts Claude, and logs per-user usage.
/// All reads/writes are scoped to userId for tenant isolation. Never mutates source library entities
/// (only ResumeVariant/ResumeVariantItem rows). Bullets are reusable blocks attached via BlockLink.
public sealed class AiResumeService(ResumeDbContext db, IClaudeClient claude, IResumeService resume) : IAiResumeService
{
    private static readonly JsonSerializerOptions Json = new() { PropertyNameCaseInsensitive = true };

    // ---------------------------------------------------------------- Feature 1: tailor a line
    private const string LineSystem =
        "You are an expert resume writer. Rewrite a single resume line so it is concise, " +
        "achievement-oriented, and tailored to the target role and company. Keep it to one line. " +
        "Preserve the facts; do not invent metrics, employers, or dates. " +
        "Return only the rewritten line — no preamble, no surrounding quotes, no leading bullet character.";

    public async Task<TailorLineResponse?> TailorLineAsync(Guid userId, Guid variantId, TailorLineRequest req, CancellationToken ct = default)
    {
        var v = await LoadVariantAsync(userId, variantId, ct);
        if (v is null) return null;
        var profile = await FirstProfileAsync(userId, v.ProfileId, ct);

        var user = new StringBuilder()
            .AppendLine(TargetLine(v))
            .AppendLine($"Candidate headline: {profile?.Headline ?? "(none)"}")
            .AppendLine()
            .AppendLine("Rewrite this resume line:")
            .Append(req.Text);
        if (!string.IsNullOrWhiteSpace(req.Instruction))
            user.AppendLine().AppendLine().Append("Extra instruction: ").Append(req.Instruction);

        var result = await claude.CompleteAsync(LineSystem, [new ClaudeMessage("user", user.ToString())], 300, ct);
        await LogAsync(userId, "tailor-line", result, variantId, ct);
        return new TailorLineResponse(req.Text, result.Text.Trim());
    }

    // ---------------------------------------------------------------- Feature 2: tailor a variant
    private const string VariantSystem =
        "You are an expert resume writer. You are given the resume lines currently in one variant, " +
        "each with an id, plus the target role and company. Rewrite each line to be concise and " +
        "tailored to the target. Preserve facts; do not invent metrics, employers, or dates. " +
        "Return JSON matching the schema: one entry per input id, echoing the id and giving a one-line suggestion.";

    private const string VariantSchema = """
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

    public async Task<TailorVariantResponse?> TailorVariantAsync(Guid userId, Guid variantId, CancellationToken ct = default)
    {
        var v = await LoadVariantAsync(userId, variantId, ct);
        if (v is null) return null;

        var blocks = await db.ContentBlocks.Where(b => b.UserId == userId).ToDictionaryAsync(b => b.Id, ct);
        var links = await db.BlockLinks.Where(l => l.UserId == userId).ToDictionaryAsync(l => l.Id, ct);

        // Tailorable lines = included BulletLink + Summary variant items (text = override or source block).
        var lines = v.Items
            .Where(i => i.IsIncluded && i.ItemType is ResumeItemType.BulletLink or ResumeItemType.Summary)
            .Select(i => new { Item = i, Text = LineTextOf(i, blocks, links) })
            .Where(x => !string.IsNullOrWhiteSpace(x.Text))
            .ToList();

        if (lines.Count == 0) return new TailorVariantResponse([]);

        var user = new StringBuilder().AppendLine(TargetLine(v)).AppendLine().AppendLine("Lines to rewrite:");
        foreach (var l in lines) user.AppendLine($"- id={l.Item.Id} :: {l.Text}");

        var result = await claude.CompleteJsonAsync(VariantSystem, [new ClaudeMessage("user", user.ToString())], VariantSchema, 4096, ct);
        await LogAsync(userId, "tailor-variant", result, variantId, ct);

        var parsed = SafeDeserialize<VariantTailorAi>(result.Text);
        var byId = lines.ToDictionary(l => l.Item.Id);
        var outItems = new List<TailoredItem>();
        foreach (var s in parsed?.Items ?? [])
        {
            if (Guid.TryParse(s.Id, out var id) && byId.TryGetValue(id, out var l) && !string.IsNullOrWhiteSpace(s.Suggestion))
                outItems.Add(new TailoredItem(id, l.Item.ItemType.ToString(), l.Text!, s.Suggestion.Trim()));
        }
        return new TailorVariantResponse(outItems);
    }

    // ---------------------------------------------------------------- Feature 3: chat
    private const string ChatSystem =
        "You are a resume coach helping the user improve one specific resume variant. Be concise and " +
        "practical. Suggest concrete wording when useful. Base advice on the variant snapshot below; " +
        "do not invent facts about the candidate.";

    public async Task<AiChatResponse?> ChatAsync(Guid userId, Guid variantId, AiChatRequest req, CancellationToken ct = default)
    {
        var v = await LoadVariantAsync(userId, variantId, ct);
        if (v is null) return null;
        if (req.Messages is null || req.Messages.Count == 0) return new AiChatResponse(string.Empty);

        var resolved = await resume.GetResolvedAsync(userId, variantId, ct);
        var system = ChatSystem + "\n\n--- Current resume variant ---\n" + Snapshot(v, resolved);

        var msgs = req.Messages.Select(m => new ClaudeMessage(m.Role, m.Content)).ToList();
        var result = await claude.CompleteAsync(system, msgs, 1024, ct);
        await LogAsync(userId, "chat", result, variantId, ct);
        return new AiChatResponse(result.Text.Trim());
    }

    // ---------------------------------------------------------------- Feature 4: create from a job
    private const string JobSystem =
        "You are a resume-tailoring assistant. Given a job description and the candidate's full content " +
        "library, choose which library items to include and rewrite each included bullet/summary for " +
        "relevance and impact. Use ONLY the candidate's real experience — never invent employers, dates, " +
        "or metrics. Reference items by their exact id. Only set rewrittenText for Bullet and Summary " +
        "items; leave it null for Experience/Project/Education/Skill. Return JSON matching the schema.";

    private const string JobSchema = """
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

    public async Task<CreateFromJobResponse> CreateVariantFromJobAsync(Guid userId, CreateFromJobRequest req, CancellationToken ct = default)
    {
        var experiences = await db.Experiences.Where(x => x.UserId == userId).ToListAsync(ct);
        var projects = await db.Projects.Where(x => x.UserId == userId).ToListAsync(ct);
        var education = await db.Education.Where(x => x.UserId == userId).ToListAsync(ct);
        var skills = await db.Skills.Where(x => x.UserId == userId).ToListAsync(ct);
        var blocks = await db.ContentBlocks.Where(x => x.UserId == userId).ToListAsync(ct);
        var links = await db.BlockLinks.Where(x => x.UserId == userId).ToListAsync(ct);
        var profile = await FirstProfileAsync(userId, null, ct);

        var summaryBlocks = blocks.Where(b => b.Type == ContentBlockType.Summary).ToList();
        var inventory = BuildInventory(experiences, projects, education, skills, blocks, links, summaryBlocks);
        var user = new StringBuilder()
            .AppendLine("JOB DESCRIPTION:").AppendLine(req.JobDescription).AppendLine()
            .AppendLine("CANDIDATE LIBRARY (reference items by id):").Append(inventory);

        var result = await claude.CompleteJsonAsync(JobSystem, [new ClaudeMessage("user", user.ToString())], JobSchema, 8192, ct);
        var selection = SafeDeserialize<JobSelectionAi>(result.Text);

        // Index the model's decisions, keeping only ids the user actually owns (drop hallucinated / cross-tenant ids).
        var owned = new HashSet<(ResumeItemType, Guid)>();
        foreach (var e in experiences) owned.Add((ResumeItemType.Experience, e.Id));
        foreach (var p in projects) owned.Add((ResumeItemType.Project, p.Id));
        foreach (var e in education) owned.Add((ResumeItemType.Education, e.Id));
        foreach (var s in skills) owned.Add((ResumeItemType.Skill, s.Id));
        foreach (var l in links) owned.Add((ResumeItemType.BulletLink, l.Id));
        foreach (var b in summaryBlocks) owned.Add((ResumeItemType.Summary, b.Id));

        var decisions = new Dictionary<(ResumeItemType, Guid), JobItemAi>();
        foreach (var it in selection?.Items ?? [])
        {
            if (MapType(it.ItemType) is { } t && Guid.TryParse(it.ItemId, out var id) && owned.Contains((t, id)))
                decisions[(t, id)] = it;
        }

        var maxSort = await db.ResumeVariants.Where(x => x.UserId == userId).MaxAsync(x => (int?)x.SortOrder, ct) ?? -1;
        var variant = new ResumeVariant
        {
            UserId = userId,
            Name = !string.IsNullOrWhiteSpace(req.Name) ? req.Name.Trim()
                 : !string.IsNullOrWhiteSpace(req.TargetRole) ? req.TargetRole.Trim()
                 : "Tailored resume",
            TargetRole = req.TargetRole,
            TargetCompany = req.TargetCompany,
            ProfileId = profile?.Id,
            OverrideHeadline = NullIfBlank(selection?.Headline),
            SortOrder = maxSort + 1,
        };

        void Add(ResumeItemType type, Guid id, int order)
        {
            var d = decisions.GetValueOrDefault((type, id));
            var item = new ResumeVariantItem
            {
                ItemType = type,
                ItemId = id,
                IsIncluded = d?.Include ?? true,   // default to included so nothing is silently dropped
                SortOrder = order,
            };
            if (type is ResumeItemType.BulletLink or ResumeItemType.Summary && !string.IsNullOrWhiteSpace(d?.RewrittenText))
                item.OverrideText = d!.RewrittenText!.Trim();
            variant.Items.Add(item);
        }

        foreach (var e in experiences) Add(ResumeItemType.Experience, e.Id, e.SortOrder);
        foreach (var p in projects) Add(ResumeItemType.Project, p.Id, p.SortOrder);
        foreach (var e in education) Add(ResumeItemType.Education, e.Id, e.SortOrder);
        foreach (var s in skills) Add(ResumeItemType.Skill, s.Id, s.SortOrder);
        foreach (var l in links) Add(ResumeItemType.BulletLink, l.Id, l.SortOrder);
        foreach (var b in summaryBlocks) Add(ResumeItemType.Summary, b.Id, b.SortOrder);

        // Apply the generated summary onto an existing standalone Summary item, if the user has one.
        if (!string.IsNullOrWhiteSpace(selection?.Summary))
        {
            var summaryId = summaryBlocks.FirstOrDefault()?.Id;
            var si = summaryId is { } sid
                ? variant.Items.FirstOrDefault(i => i.ItemType == ResumeItemType.Summary && i.ItemId == sid)
                : null;
            if (si is not null) { si.OverrideText = selection!.Summary!.Trim(); si.IsIncluded = true; }
        }

        db.ResumeVariants.Add(variant);
        await db.SaveChangesAsync(ct);
        await LogAsync(userId, "from-job", result, variant.Id, ct);
        return new CreateFromJobResponse(variant.Id);
    }

    // ---------------------------------------------------------------- Usage
    public async Task<AiUsageSummary> GetUsageAsync(Guid userId, CancellationToken ct = default)
    {
        var rows = db.AiUsage.Where(u => u.UserId == userId);
        return new AiUsageSummary(
            await rows.CountAsync(ct),
            await rows.SumAsync(u => u.InputTokens, ct),
            await rows.SumAsync(u => u.OutputTokens, ct));
    }

    public async Task<AiUsageDetail> GetUsageDetailAsync(Guid userId, CancellationToken ct = default)
    {
        var rows = db.AiUsage.Where(u => u.UserId == userId);

        var summary = new AiUsageSummary(
            await rows.CountAsync(ct),
            await rows.SumAsync(u => u.InputTokens, ct),
            await rows.SumAsync(u => u.OutputTokens, ct));

        // Aggregate in the DB, then order in memory (EF can't translate OrderBy over the projected DTO).
        var byFeature = (await rows
            .GroupBy(u => u.Feature)
            .Select(g => new AiUsageByKey(g.Key, g.Count(), g.Sum(u => (long)u.InputTokens), g.Sum(u => (long)u.OutputTokens)))
            .ToListAsync(ct))
            .OrderByDescending(x => x.Calls)
            .ToList();

        var byModel = (await rows
            .GroupBy(u => u.Model)
            .Select(g => new AiUsageByKey(g.Key, g.Count(), g.Sum(u => (long)u.InputTokens), g.Sum(u => (long)u.OutputTokens)))
            .ToListAsync(ct))
            .OrderByDescending(x => x.Calls)
            .ToList();

        var recent = await rows
            .OrderByDescending(u => u.CreatedAt)
            .Take(20)
            .Select(u => new AiUsageRecentCall(u.CreatedAt, u.Feature, u.Model, u.InputTokens, u.OutputTokens))
            .ToListAsync(ct);

        return new AiUsageDetail(summary, byFeature, byModel, recent);
    }

    // ---------------------------------------------------------------- helpers
    private Task<ResumeVariant?> LoadVariantAsync(Guid userId, Guid variantId, CancellationToken ct) =>
        db.ResumeVariants.Include(v => v.Items)
            .FirstOrDefaultAsync(v => v.UserId == userId && v.Id == variantId, ct);

    private async Task<Profile?> FirstProfileAsync(Guid userId, Guid? preferredId, CancellationToken ct)
    {
        var profiles = await db.Profiles.Where(p => p.UserId == userId).OrderBy(p => p.SortOrder).ToListAsync(ct);
        return profiles.FirstOrDefault(p => p.Id == preferredId) ?? profiles.FirstOrDefault();
    }

    private async Task LogAsync(Guid userId, string feature, ClaudeResult r, Guid? variantId, CancellationToken ct)
    {
        // Usage logging must never break the user-facing response.
        try
        {
            db.AiUsage.Add(new AiUsage
            {
                UserId = userId,
                Feature = feature,
                Model = r.Model,
                InputTokens = r.InputTokens,
                OutputTokens = r.OutputTokens,
                VariantId = variantId,
            });
            await db.SaveChangesAsync(ct);
        }
        catch { /* swallow */ }
    }

    private static ResumeItemType? MapType(string? s) => s?.ToLowerInvariant() switch
    {
        "experience" => ResumeItemType.Experience,
        "project" => ResumeItemType.Project,
        "education" => ResumeItemType.Education,
        "skill" => ResumeItemType.Skill,
        "bullet" => ResumeItemType.BulletLink,
        "summary" => ResumeItemType.Summary,
        _ => null,
    };

    private static string TargetLine(ResumeVariant v) =>
        $"Target role: {v.TargetRole ?? "(unspecified)"}. Target company: {v.TargetCompany ?? "(unspecified)"}.";

    // Resolved text for a BulletLink/Summary variant item (override wins; else the source block text).
    private static string? LineTextOf(
        ResumeVariantItem item, IReadOnlyDictionary<Guid, ContentBlock> blocks, IReadOnlyDictionary<Guid, BlockLink> links)
    {
        if (item.OverrideText is { Length: > 0 } o) return o;
        if (item.ItemType == ResumeItemType.Summary && blocks.TryGetValue(item.ItemId, out var sb)) return sb.Text;
        if (item.ItemType == ResumeItemType.BulletLink && links.TryGetValue(item.ItemId, out var l)
            && blocks.TryGetValue(l.BlockId, out var bb)) return bb.Text;
        return null;
    }

    private static string? NullIfBlank(string? s) => string.IsNullOrWhiteSpace(s) ? null : s.Trim();

    private static T? SafeDeserialize<T>(string json) where T : class
    {
        try { return JsonSerializer.Deserialize<T>(json, Json); }
        catch { return null; }
    }

    private static string Snapshot(ResumeVariant v, ResolvedResume? r)
    {
        var sb = new StringBuilder();
        sb.AppendLine(TargetLine(v));
        if (r is null) return sb.ToString();
        sb.AppendLine($"Name: {r.Profile.FullName}");
        if (!string.IsNullOrWhiteSpace(r.Profile.Headline)) sb.AppendLine($"Headline: {r.Profile.Headline}");
        if (!string.IsNullOrWhiteSpace(r.Summary)) sb.AppendLine($"Summary: {r.Summary}");
        foreach (var e in r.Experiences)
        {
            sb.AppendLine($"Experience: {e.Role} @ {e.Company}");
            foreach (var b in e.Bullets) sb.AppendLine($"  - {b}");
        }
        foreach (var p in r.Projects)
        {
            sb.AppendLine($"Project: {p.Name}");
            foreach (var b in p.Bullets) sb.AppendLine($"  - {b}");
        }
        if (r.Skills.Count > 0) sb.AppendLine("Skills: " + string.Join(", ", r.Skills.Select(s => s.Name)));
        return sb.ToString();
    }

    private static string BuildInventory(
        IReadOnlyList<Experience> experiences, IReadOnlyList<Project> projects,
        IReadOnlyList<Education> education, IReadOnlyList<Skill> skills,
        IReadOnlyList<ContentBlock> blocks, IReadOnlyList<BlockLink> links, IReadOnlyList<ContentBlock> summaryBlocks)
    {
        var expLabel = experiences.ToDictionary(e => e.Id, e => $"{e.Role} @ {e.Company}");
        var projLabel = projects.ToDictionary(p => p.Id, p => p.Name);
        var blockText = blocks.ToDictionary(b => b.Id, b => b.Text);
        var sb = new StringBuilder();

        foreach (var e in experiences) sb.AppendLine($"EXPERIENCE id={e.Id} :: {e.Role} @ {e.Company}");
        foreach (var p in projects) sb.AppendLine($"PROJECT id={p.Id} :: {p.Name}{(p.Summary is { Length: > 0 } ? " — " + p.Summary : "")}");
        foreach (var e in education) sb.AppendLine($"EDUCATION id={e.Id} :: {e.Degree} {e.Field} @ {e.School}".Replace("  ", " "));
        foreach (var s in skills) sb.AppendLine($"SKILL id={s.Id} :: {s.Name}{(s.Category is { Length: > 0 } ? $" ({s.Category})" : "")}");
        // Bullets are attached to an owner via a link; reference them by LINK id.
        foreach (var l in links)
        {
            var owner = l.OwnerType switch
            {
                ContentOwnerType.Experience when expLabel.TryGetValue(l.OwnerId, out var lbl) => $" [under {lbl}]",
                ContentOwnerType.Project when projLabel.TryGetValue(l.OwnerId, out var lbl) => $" [under {lbl}]",
                _ => "",
            };
            sb.AppendLine($"BULLET id={l.Id}{owner} :: {blockText.GetValueOrDefault(l.BlockId, "")}");
        }
        foreach (var b in summaryBlocks) sb.AppendLine($"SUMMARY id={b.Id} :: {b.Text}");
        return sb.ToString();
    }
}

// Shapes Claude returns for structured-output calls (deserialized case-insensitively).
file sealed record VariantTailorAi(List<VariantTailorItemAi>? Items);
file sealed record VariantTailorItemAi(string? Id, string? Suggestion);
file sealed record JobSelectionAi(List<JobItemAi>? Items, string? Summary, string? Headline);
file sealed record JobItemAi(string? ItemType, string? ItemId, bool Include, string? RewrittenText);

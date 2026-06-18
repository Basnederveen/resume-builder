using System.Text.Json;
using Anthropic;
using Anthropic.Models.Messages;
using Microsoft.Extensions.Options;
using Rb.Core.Ai;

namespace Rb.Api.Ai;

/// The only file that touches the Anthropic SDK. Wraps the Messages API behind IClaudeClient.
/// Registered as a singleton (the SDK client is thread-safe and holds no per-request state).
public sealed class AnthropicClaudeClient : IClaudeClient
{
    private readonly AnthropicClient? _client;
    private readonly AnthropicOptions _options;

    public AnthropicClaudeClient(IOptions<AnthropicOptions> options)
    {
        _options = options.Value;
        // Build the client only if a key is configured. The key is validated lazily (see Client) so
        // that non-Claude paths (usage totals, tenant 404s) still work when no key is set — only an
        // actual Claude call fails, and with a clear message.
        _client = string.IsNullOrWhiteSpace(_options.ApiKey) ? null : new AnthropicClient { ApiKey = _options.ApiKey };
    }

    private AnthropicClient Client => _client ?? throw new InvalidOperationException(
        "Anthropic API key is not configured. Set the Anthropic__ApiKey environment variable " +
        "(or 'Anthropic:ApiKey' via user-secrets) before using AI features.");

    public async Task<ClaudeResult> CompleteAsync(string system, IReadOnlyList<ClaudeMessage> messages,
        int maxTokens = 1024, CancellationToken ct = default)
    {
        var response = await Client.Messages.Create(BuildParams(system, messages, maxTokens), cancellationToken: ct);
        return ToResult(response);
    }

    private ClaudeResult ToResult(Message response)
    {
        var text = string.Concat(
            response.Content
                .Select(b => b.Value)
                .OfType<TextBlock>()
                .Select(t => t.Text));

        var usage = response.Usage;
        return new ClaudeResult(text, (int)(usage?.InputTokens ?? 0), (int)(usage?.OutputTokens ?? 0), _options.Model);
    }

    public async Task<ClaudeResult> CompleteJsonAsync(string system, IReadOnlyList<ClaudeMessage> messages,
        string jsonSchema, int maxTokens = 4096, CancellationToken ct = default)
    {
        using var doc = JsonDocument.Parse(jsonSchema);
        var schema = doc.RootElement.EnumerateObject().ToDictionary(p => p.Name, p => p.Value.Clone());

        var outputConfig = new OutputConfig { Format = new JsonOutputFormat { Schema = schema } };
        var response = await Client.Messages.Create(BuildParams(system, messages, maxTokens, outputConfig), cancellationToken: ct);
        return ToResult(response);
    }

    private MessageCreateParams BuildParams(string system, IReadOnlyList<ClaudeMessage> messages,
        int maxTokens, OutputConfig? outputConfig = null) =>
        new()
        {
            // Haiku 4.5 — no Thinking/Effort/Temperature (unsupported on this model).
            Model = Model.ClaudeHaiku4_5,
            MaxTokens = maxTokens,
            System = system,
            OutputConfig = outputConfig,
            Messages = messages
                .Select(m => new MessageParam
                {
                    Role = string.Equals(m.Role, "assistant", StringComparison.OrdinalIgnoreCase)
                        ? Role.Assistant
                        : Role.User,
                    Content = m.Content,
                })
                .ToList(),
        };
}

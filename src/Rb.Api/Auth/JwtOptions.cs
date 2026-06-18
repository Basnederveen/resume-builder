namespace Rb.Api.Auth;

public sealed class JwtOptions
{
    public const string SectionName = "Jwt";

    public string Secret { get; set; } = string.Empty;
    public string Issuer { get; set; } = "ResumeBuilder";
    public string Audience { get; set; } = "ResumeBuilder";
    public int ExpiryMinutes { get; set; } = 60 * 24 * 7; // 7 days
}

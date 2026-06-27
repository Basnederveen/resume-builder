namespace Rb.Contracts.Auth;

public record RegisterRequest(string Email, string Password, string FullName);

public record LoginRequest(string Email, string Password);

public record UserDto(Guid Id, string Email, string FullName, AiInfo Ai);

/// <summary>The user's AI status, surfaced on /auth/me so the UI knows whether to prompt for a key.</summary>
public record AiInfo(bool HasKey);

public record AuthResponse(string Token, UserDto User);

public record UpdateProfileRequest(string FullName);

public record ChangePasswordRequest(string CurrentPassword, string NewPassword);

/// <summary>Set the caller's own Anthropic API key (bring-your-own-key).</summary>
public record SetAiKeyRequest(string ApiKey);

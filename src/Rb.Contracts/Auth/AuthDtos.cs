namespace Rb.Contracts.Auth;

public record RegisterRequest(string Email, string Password, string FullName);

public record LoginRequest(string Email, string Password);

public record UserDto(Guid Id, string Email, string FullName, BillingInfo Billing);

/// <summary>The user's AI entitlement, surfaced on /auth/me so the UI can gate AI features.</summary>
public record BillingInfo(bool IsPaid, int CreditsRemaining, string SubscriptionStatus, DateTime? CurrentPeriodEnd);

public record AuthResponse(string Token, UserDto User);

public record UpdateProfileRequest(string FullName);

public record ChangePasswordRequest(string CurrentPassword, string NewPassword);

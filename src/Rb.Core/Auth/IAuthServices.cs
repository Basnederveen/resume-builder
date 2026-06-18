using Rb.Core.Entities;

namespace Rb.Core.Auth;

public interface IPasswordHasher
{
    string Hash(string password);
    bool Verify(string password, string hash);
}

public interface IJwtTokenService
{
    string CreateToken(User user);
}

/// Resolves the authenticated user's id from the current request (set in v1 by JWT middleware).
public interface ICurrentUser
{
    Guid UserId { get; }
    bool IsAuthenticated { get; }
}

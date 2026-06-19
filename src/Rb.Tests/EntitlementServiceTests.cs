using Rb.Core.Entities;
using Rb.Data.Billing;
using Xunit;

namespace Rb.Tests;

public class EntitlementServiceTests
{
    private static async Task<(Rb.Data.ResumeDbContext db, Guid userId)> SeedUserAsync(int credits)
    {
        var db = SqliteDbContextFixture.CreateContext();
        var user = new User { Email = $"u-{Guid.NewGuid():N}@example.com", PasswordHash = "x", AiCreditsBalance = credits };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return (db, user.Id);
    }

    [Fact]
    public async Task CanUseAi_is_false_with_zero_credits()
    {
        var (db, userId) = await SeedUserAsync(0);
        using (db)
        {
            var svc = new EntitlementService(db);
            Assert.False(await svc.CanUseAiAsync(userId));
        }
    }

    [Fact]
    public async Task CanUseAi_is_true_with_credits()
    {
        var (db, userId) = await SeedUserAsync(2);
        using (db)
        {
            var svc = new EntitlementService(db);
            Assert.True(await svc.CanUseAiAsync(userId));
        }
    }

    [Fact]
    public async Task TrySpend_decrements_one_credit_and_succeeds()
    {
        var (db, userId) = await SeedUserAsync(2);
        using (db)
        {
            var svc = new EntitlementService(db);
            Assert.True(await svc.TrySpendAiUseAsync(userId));
            Assert.Equal(1, (await svc.GetStatusAsync(userId)).CreditsRemaining);
        }
    }

    [Fact]
    public async Task TrySpend_fails_with_zero_credits()
    {
        var (db, userId) = await SeedUserAsync(0);
        using (db)
        {
            var svc = new EntitlementService(db);
            Assert.False(await svc.TrySpendAiUseAsync(userId));
        }
    }

    [Fact]
    public async Task AddCredits_increases_balance()
    {
        var (db, userId) = await SeedUserAsync(1);
        using (db)
        {
            var svc = new EntitlementService(db);
            await svc.AddCreditsAsync(userId, 10);
            Assert.Equal(11, (await svc.GetStatusAsync(userId)).CreditsRemaining);
        }
    }
}

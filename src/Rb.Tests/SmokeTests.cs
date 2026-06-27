using Microsoft.EntityFrameworkCore;
using Rb.Core.Entities;
using Xunit;

namespace Rb.Tests;

public class SmokeTests
{
    [Fact]
    public async Task Can_persist_and_read_back_a_user()
    {
        using var db = SqliteDbContextFixture.CreateContext();
        var user = new User { Email = "smoke@example.com", PasswordHash = "x" };
        db.Users.Add(user);
        await db.SaveChangesAsync();

        var loaded = await db.Users.SingleAsync(u => u.Email == "smoke@example.com");
        Assert.Equal("smoke@example.com", loaded.Email);
    }
}

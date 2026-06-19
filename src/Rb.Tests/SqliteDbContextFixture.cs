using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Rb.Data;

namespace Rb.Tests;

/// <summary>
/// Builds a ResumeDbContext over a private in-memory SQLite database. The connection is kept
/// open for the lifetime of the context (closing it drops the schema). A relational provider is
/// required because EntitlementService uses ExecuteUpdateAsync, unsupported by the EF InMemory provider.
/// </summary>
public static class SqliteDbContextFixture
{
    public static ResumeDbContext CreateContext()
    {
        var connection = new SqliteConnection("DataSource=:memory:");
        connection.Open();

        var options = new DbContextOptionsBuilder<ResumeDbContext>()
            .UseSqlite(connection)
            .Options;

        var db = new ResumeDbContext(options);
        db.Database.EnsureCreated();
        return db;
    }
}

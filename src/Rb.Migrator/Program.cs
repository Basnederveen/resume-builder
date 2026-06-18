using Microsoft.EntityFrameworkCore;
using Rb.Data;

// One-off migrator: applies EF migrations and seeds system templates, then exits.
// Used by the `migrator` service in docker-compose.prod.yml (profile: migrate).
var conn = Environment.GetEnvironmentVariable("ConnectionStrings__ResumeDb")
           ?? throw new InvalidOperationException("ConnectionStrings__ResumeDb is not set.");

var options = new DbContextOptionsBuilder<ResumeDbContext>()
    .UseNpgsql(conn)
    .Options;

await using var db = new ResumeDbContext(options);

Console.WriteLine("Applying migrations…");
await db.Database.MigrateAsync();
Console.WriteLine("Seeding system templates…");
await DbSeeder.SeedAsync(db);
Console.WriteLine("Migrator done.");

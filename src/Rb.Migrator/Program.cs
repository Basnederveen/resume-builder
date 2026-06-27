using Microsoft.EntityFrameworkCore;
using Rb.Data;

// One-off DB initializer: creates the schema directly from the model (no EF migrations yet,
// pre-release) and seeds system templates, then exits.
// Used by the `migrator` service in docker-compose.prod.yml (profile: migrate).
var conn = Environment.GetEnvironmentVariable("ConnectionStrings__ResumeDb")
           ?? throw new InvalidOperationException("ConnectionStrings__ResumeDb is not set.");

var options = new DbContextOptionsBuilder<ResumeDbContext>()
    .UseNpgsql(conn)
    .Options;

await using var db = new ResumeDbContext(options);

Console.WriteLine("Creating schema…");
await db.Database.EnsureCreatedAsync();
Console.WriteLine("Seeding system templates…");
await DbSeeder.SeedAsync(db);
Console.WriteLine("Database init done.");

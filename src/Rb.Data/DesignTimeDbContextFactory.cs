using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace Rb.Data;

// Lets `dotnet ef migrations` run against Rb.Data without booting the API.
// Uses the dev connection string unless overridden via ConnectionStrings__ResumeDb.
public class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<ResumeDbContext>
{
    public ResumeDbContext CreateDbContext(string[] args)
    {
        var conn = Environment.GetEnvironmentVariable("ConnectionStrings__ResumeDb")
                   ?? "Host=localhost;Port=5433;Database=resumebuilder;Username=resumebuilder;Password=ResumeDev123!";

        var options = new DbContextOptionsBuilder<ResumeDbContext>()
            .UseNpgsql(conn)
            .Options;

        return new ResumeDbContext(options);
    }
}

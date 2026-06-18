using Microsoft.EntityFrameworkCore;

namespace Rb.Data;

public static class DbSeeder
{
    /// Upserts built-in system templates so edits to SystemTemplates propagate on restart.
    public static async Task SeedAsync(ResumeDbContext db, CancellationToken ct = default)
    {
        var def = SystemTemplates.Default();
        var existing = await db.Templates.FirstOrDefaultAsync(t => t.Id == def.Id, ct);
        if (existing is null)
        {
            db.Templates.Add(def);
        }
        else
        {
            existing.Name = def.Name;
            existing.Html = def.Html;
            existing.Css = def.Css;
            existing.IsSystem = true;
        }
        await db.SaveChangesAsync(ct);
    }
}

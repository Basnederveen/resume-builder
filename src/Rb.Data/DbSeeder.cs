using Microsoft.EntityFrameworkCore;

namespace Rb.Data;

public static class DbSeeder
{
    /// Upserts built-in system templates so edits to SystemTemplates propagate on restart.
    public static async Task SeedAsync(ResumeDbContext db, CancellationToken ct = default)
    {
        foreach (var tpl in SystemTemplates.All())
        {
            var existing = await db.Templates.FirstOrDefaultAsync(t => t.Id == tpl.Id, ct);
            if (existing is null)
            {
                db.Templates.Add(tpl);
            }
            else
            {
                existing.Name = tpl.Name;
                existing.Html = tpl.Html;
                existing.Css = tpl.Css;
                existing.IsSystem = true;
            }
        }
        await db.SaveChangesAsync(ct);
    }
}

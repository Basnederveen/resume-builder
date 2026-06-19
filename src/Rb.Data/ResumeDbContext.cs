using Microsoft.EntityFrameworkCore;
using Rb.Core.Entities;
using Rb.Core.Entities.Billing;

namespace Rb.Data;

public class ResumeDbContext(DbContextOptions<ResumeDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Profile> Profiles => Set<Profile>();
    public DbSet<Experience> Experiences => Set<Experience>();
    public DbSet<Project> Projects => Set<Project>();
    public DbSet<Education> Education => Set<Education>();
    public DbSet<Skill> Skills => Set<Skill>();
    public DbSet<ContentBlock> ContentBlocks => Set<ContentBlock>();
    public DbSet<BlockLink> BlockLinks => Set<BlockLink>();
    public DbSet<Tag> Tags => Set<Tag>();
    public DbSet<ResumeVariant> ResumeVariants => Set<ResumeVariant>();
    public DbSet<ResumeVariantItem> ResumeVariantItems => Set<ResumeVariantItem>();
    public DbSet<ResumeTemplate> Templates => Set<ResumeTemplate>();
    public DbSet<AiUsage> AiUsage => Set<AiUsage>();

    // --- Billing ---
    public DbSet<Subscription> Subscriptions => Set<Subscription>();
    public DbSet<PaymentEvent> PaymentEvents => Set<PaymentEvent>();
    public DbSet<CreditPurchase> CreditPurchases => Set<CreditPurchase>();

    // --- Style presets (template editor) ---
    public DbSet<StylePreset> StylePresets => Set<StylePreset>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<User>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Email).IsRequired().HasMaxLength(256);
            e.HasIndex(x => x.Email).IsUnique();
            e.Property(x => x.PasswordHash).IsRequired();
            e.HasOne(x => x.Subscription)
             .WithOne(s => s.User)
             .HasForeignKey<Subscription>(s => s.UserId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        b.Entity<Subscription>(e =>
        {
            e.HasKey(x => x.Id);
            e.HasIndex(x => x.UserId).IsUnique();
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(32);
            e.Property(x => x.ProviderCustomerId).HasMaxLength(128);
            e.Property(x => x.ProviderSubscriptionId).HasMaxLength(128);
        });

        b.Entity<PaymentEvent>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.ProviderPaymentId).IsRequired().HasMaxLength(128);
            e.HasIndex(x => x.ProviderPaymentId).IsUnique(); // idempotency guard
            e.HasIndex(x => x.UserId);
            e.Property(x => x.EventType).IsRequired().HasMaxLength(48);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(32);
            e.Property(x => x.Amount).HasColumnType("numeric(12,2)");
        });

        b.Entity<CreditPurchase>(e =>
        {
            e.HasKey(x => x.Id);
            e.HasIndex(x => x.UserId);
            e.HasIndex(x => x.ProviderPaymentId);
            e.Property(x => x.PackId).IsRequired().HasMaxLength(48);
            e.Property(x => x.ProviderPaymentId).HasMaxLength(128);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(32);
            e.Property(x => x.TotalAmount).HasColumnType("numeric(12,2)");
        });

        ConfigureOwned<Profile>(b);
        b.Entity<Profile>(e =>
        {
            e.Property(x => x.FullName).HasMaxLength(200);
            // Social links live in a single jsonb column on the profile row.
            e.OwnsMany(x => x.SocialLinks, l => l.ToJson());
        });

        ConfigureOwned<Experience>(b);
        ConfigureOwned<Project>(b);
        ConfigureOwned<Education>(b);
        ConfigureOwned<Skill>(b);
        ConfigureOwned<Tag>(b);
        ConfigureOwned<ContentBlock>(b);
        ConfigureOwned<BlockLink>(b);

        b.Entity<ContentBlock>(e =>
        {
            e.Property(x => x.Type).HasConversion<string>().HasMaxLength(32);
            e.Property(x => x.Text).IsRequired();
            e.HasMany(x => x.Tags)
             .WithMany(t => t.Blocks)
             .UsingEntity(j => j.ToTable("ContentBlockTags"));
        });

        b.Entity<BlockLink>(e =>
        {
            e.Property(x => x.OwnerType).HasConversion<string>().HasMaxLength(32);
            e.HasIndex(x => new { x.UserId, x.OwnerType, x.OwnerId });
            e.HasOne(x => x.Block)
             .WithMany(blk => blk.Links)
             .HasForeignKey(x => x.BlockId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        ConfigureOwned<ResumeVariant>(b);
        b.Entity<ResumeVariant>(e =>
        {
            e.HasMany(x => x.Items)
             .WithOne(i => i.Variant!)
             .HasForeignKey(i => i.VariantId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        b.Entity<ResumeVariantItem>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.ItemType).HasConversion<string>().HasMaxLength(32);
            e.HasIndex(x => new { x.VariantId, x.ItemType });
        });

        b.Entity<ResumeTemplate>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Name).IsRequired().HasMaxLength(120);
            e.HasIndex(x => x.UserId);
        });

        ConfigureOwned<AiUsage>(b);
        b.Entity<AiUsage>(e =>
        {
            e.Property(x => x.Feature).IsRequired().HasMaxLength(32);
            e.Property(x => x.Model).IsRequired().HasMaxLength(64);
            e.HasIndex(x => new { x.UserId, x.CreatedAt });
        });

        ConfigureOwned<StylePreset>(b);
        b.Entity<StylePreset>(e => e.Property(x => x.Name).IsRequired().HasMaxLength(120));

        base.OnModelCreating(b);
    }

    private static void ConfigureOwned<T>(ModelBuilder b) where T : OwnedEntity
    {
        b.Entity<T>(e =>
        {
            e.HasKey(x => x.Id);
            e.HasIndex(x => x.UserId);
            e.HasQueryFilter(x => x.DeletedAt == null);
        });
    }
}

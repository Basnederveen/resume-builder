# Remove Subscriptions → Credits-Only Billing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the recurring "Pro" subscription entirely so AI features are purely pay-as-you-go with AI credits, and grant new users a small free credit allowance.

**Architecture:** Slim the entitlement layer to a credits-only model, strip subscription code from the Mollie provider / billing controller / DTOs, delete the `Subscription` entity + table via an EF migration, prune subscription fields from admin reporting, and update both frontends. A new `Rb.Tests` xUnit project anchors the entitlement behavior with TDD.

**Tech Stack:** ASP.NET Core .NET 8, EF Core 8 (Npgsql; SQLite in-memory for tests), xUnit, React 18 + TypeScript + MUI (pnpm/Vite).

## Global Constraints

- .NET SDK 8.0.4xx (pinned in `global.json`); target framework `net8.0`.
- Central package versions only — every NuGet package version goes in `Directory.Packages.props`; `.csproj` files reference packages **without** a `Version` attribute.
- EF Core packages stay at `8.0.11` (match the existing pin).
- `WelcomeCredits` default value is **3**.
- Keep `User.AiCreditsBalance` and `User.PaymentCustomerId`; keep the `PaymentEvent` and `CreditPurchase` tables.
- No subscription remnants: remove subscription event-type labels rather than keeping them for legacy (pre-launch WIP, no data to preserve).
- Run all `dotnet` / `git` / `pnpm` commands from the repo root `D:\Repositories\BasAutomationServices\ResumeBuilder` unless stated otherwise.
- The backend API auto-applies migrations and runs `DevDataSeeder` on startup (`src/Rb.Api/Program.cs`).

---

## File Structure

**Backend (delete / modify):**
- `src/Rb.Core/Billing/IEntitlementService.cs` — trim interface + `EntitlementStatus` record.
- `src/Rb.Data/Billing/EntitlementService.cs` — credits-only implementation.
- `src/Rb.Core/Billing/IPaymentProvider.cs` — drop subscription methods.
- `src/Rb.Api/Billing/MolliePaymentProvider.cs` — drop subscription methods + webhook branches.
- `src/Rb.Core/Billing/BillingOptions.cs` — drop subscription price/name, add `WelcomeCredits`.
- `src/Rb.Api/Controllers/BillingController.cs` — drop subscribe/cancel endpoints, slim Plan, fix `DescribeOrder`.
- `src/Rb.Contracts/Billing/BillingDtos.cs` — slim `PlanInfo`.
- `src/Rb.Contracts/Auth/AuthDtos.cs` — slim `BillingInfo`.
- `src/Rb.Api/Controllers/AuthController.cs` — slim `BillingFor`, grant welcome credits on register.
- `src/Rb.Api/appsettings.json` — `Billing` config changes.
- `src/Rb.Api/DevDataSeeder.cs` — demo user gets welcome credits.
- `src/Rb.Contracts/Admin/AdminDtos.cs` — drop subscription fields from admin DTOs.
- `src/Rb.Api/Services/Admin/AdminBillingService.cs`, `AdminDashboardService.cs`, `AdminUsersService.cs` — drop subscription queries/projections.
- `src/Rb.Core/Entities/Billing/Subscription.cs` — **delete**.
- `src/Rb.Core/Entities/User.cs` — remove `Subscription` nav.
- `src/Rb.Data/ResumeDbContext.cs` — remove `Subscriptions` DbSet + model config.
- `src/Rb.Data/Migrations/*` — new `RemoveSubscriptions` migration (generated).

**Backend (create):**
- `src/Rb.Tests/Rb.Tests.csproj` — xUnit test project.
- `src/Rb.Tests/EntitlementServiceTests.cs` — entitlement unit tests.
- `src/Rb.Tests/SqliteDbContextFixture.cs` — SQLite in-memory `ResumeDbContext` helper.

**Frontend webapp (modify):**
- `frontend/packages/webapp/src/auth/authStore.ts`, `components/AppLayout.tsx`, `lib/billing.ts`,
  `pages/account/AccountBilling.tsx`, `pages/account/AccountOverview.tsx`,
  `pages/account/AccountOrders.tsx`, `pages/VariantWorkspace.tsx`.

**Frontend admin (modify):**
- `frontend/packages/admin/src/services/adminApi.ts`, `pages/DashboardPage.tsx`,
  `pages/BillingPage.tsx`, `pages/UsersPage.tsx`, `pages/UserDetailPage.tsx`.

---

## Task 1: Stand up the `Rb.Tests` project with a SQLite fixture

**Files:**
- Create: `src/Rb.Tests/Rb.Tests.csproj`
- Create: `src/Rb.Tests/SqliteDbContextFixture.cs`
- Create: `src/Rb.Tests/SmokeTests.cs`
- Modify: `Directory.Packages.props`
- Modify: `ResumeBuilder.sln`

**Interfaces:**
- Produces: `SqliteDbContextFixture.CreateContext()` → returns a fresh `ResumeDbContext` backed by an open in-memory SQLite connection with the schema created. Caller disposes it.

- [ ] **Step 1: Add test package versions to `Directory.Packages.props`**

Inside the `<ItemGroup>`, after the AI line, add:

```xml
    <!-- Testing -->
    <PackageVersion Include="Microsoft.NET.Test.Sdk" Version="17.11.1" />
    <PackageVersion Include="xunit" Version="2.9.2" />
    <PackageVersion Include="xunit.runner.visualstudio" Version="2.8.2" />
    <PackageVersion Include="Microsoft.EntityFrameworkCore.Sqlite" Version="8.0.11" />
```

- [ ] **Step 2: Create the test project file**

Create `src/Rb.Tests/Rb.Tests.csproj`:

```xml
<Project Sdk="Microsoft.NET.Sdk">

  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <IsPackable>false</IsPackable>
  </PropertyGroup>

  <ItemGroup>
    <PackageReference Include="Microsoft.NET.Test.Sdk" />
    <PackageReference Include="xunit" />
    <PackageReference Include="xunit.runner.visualstudio" />
    <PackageReference Include="Microsoft.EntityFrameworkCore.Sqlite" />
  </ItemGroup>

  <ItemGroup>
    <ProjectReference Include="..\Rb.Core\Rb.Core.csproj" />
    <ProjectReference Include="..\Rb.Data\Rb.Data.csproj" />
  </ItemGroup>

</Project>
```

- [ ] **Step 3: Add the project to the solution**

Run: `dotnet sln ResumeBuilder.sln add src/Rb.Tests/Rb.Tests.csproj`
Expected: `Project ... added to the solution.`

- [ ] **Step 4: Create the SQLite fixture**

Create `src/Rb.Tests/SqliteDbContextFixture.cs`:

```csharp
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
```

- [ ] **Step 5: Write a smoke test**

Create `src/Rb.Tests/SmokeTests.cs`:

```csharp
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
        var user = new User { Email = "smoke@example.com", PasswordHash = "x", AiCreditsBalance = 7 };
        db.Users.Add(user);
        await db.SaveChangesAsync();

        var loaded = await db.Users.SingleAsync(u => u.Email == "smoke@example.com");
        Assert.Equal(7, loaded.AiCreditsBalance);
    }
}
```

- [ ] **Step 6: Restore and run the test**

Run: `dotnet test src/Rb.Tests/Rb.Tests.csproj`
Expected: build succeeds, `Passed!  - Failed: 0, Passed: 1`.
(If `EnsureCreated` throws on the `.ToJson()` owned collection, that is a real environment problem — stop and report; do not work around it by mocking.)

- [ ] **Step 7: Commit**

```bash
git add Directory.Packages.props ResumeBuilder.sln src/Rb.Tests
git commit -m "test: add Rb.Tests project with SQLite in-memory fixture"
```

---

## Task 2: Credits-only entitlement layer + welcome credits (TDD core)

This is the coupled core: slimming `EntitlementStatus`/`BillingInfo` and removing the provider's
subscription methods must happen together for `Rb.Api` to compile. The entitlement tests are the
TDD anchor; the remaining edits in this task are what make them (and the build) green.

**Files:**
- Test: `src/Rb.Tests/EntitlementServiceTests.cs` (create)
- Modify: `src/Rb.Core/Billing/IEntitlementService.cs`
- Modify: `src/Rb.Data/Billing/EntitlementService.cs`
- Modify: `src/Rb.Core/Billing/IPaymentProvider.cs`
- Modify: `src/Rb.Api/Billing/MolliePaymentProvider.cs`
- Modify: `src/Rb.Core/Billing/BillingOptions.cs`
- Modify: `src/Rb.Contracts/Billing/BillingDtos.cs`
- Modify: `src/Rb.Contracts/Auth/AuthDtos.cs`
- Modify: `src/Rb.Api/Controllers/BillingController.cs`
- Modify: `src/Rb.Api/Controllers/AuthController.cs`
- Modify: `src/Rb.Api/appsettings.json`
- Modify: `src/Rb.Api/DevDataSeeder.cs`

**Interfaces:**
- Produces:
  - `record EntitlementStatus(int CreditsRemaining)`
  - `IEntitlementService` = `GetStatusAsync(Guid, CancellationToken) -> Task<EntitlementStatus>`,
    `CanUseAiAsync(Guid, CancellationToken) -> Task<bool>`,
    `TrySpendAiUseAsync(Guid, CancellationToken) -> Task<bool>`,
    `AddCreditsAsync(Guid, int, CancellationToken) -> Task`
  - `record BillingInfo(int CreditsRemaining)`
  - `record PlanInfo(IReadOnlyList<CreditPackDto> CreditPacks)`
  - `BillingOptions.WelcomeCredits` (int, default 3)
- Consumes: `SqliteDbContextFixture.CreateContext()` from Task 1.

- [ ] **Step 1: Write the failing entitlement tests**

Create `src/Rb.Tests/EntitlementServiceTests.cs`:

```csharp
using Rb.Core.Entities;
using Rb.Data.Billing;
using Xunit;

namespace Rb.Tests;

public class EntitlementServiceTests
{
    private static async Task<(Rb.Data.ResumeDbContext db, Guid userId)> SeedUserAsync(int credits)
    {
        var db = SqliteDbContextFixture.CreateContext();
        var user = new User { Email = $"u{credits}@example.com", PasswordHash = "x", AiCreditsBalance = credits };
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
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `dotnet test src/Rb.Tests/Rb.Tests.csproj`
Expected: BUILD FAILS — `EntitlementStatus` still takes 4 constructor args and `GetStatusAsync(...).CreditsRemaining` references a record being changed. This is the expected red state.

- [ ] **Step 3: Slim `IEntitlementService` + `EntitlementStatus`**

Replace the entire contents of `src/Rb.Core/Billing/IEntitlementService.cs`:

```csharp
namespace Rb.Core.Billing;

/// <summary>
/// Owns the read/write of a user's AI entitlement: a one-off AI credit balance.
/// Gating uses <see cref="CanUseAiAsync"/> before work and <see cref="TrySpendAiUseAsync"/> after success.
/// </summary>
public interface IEntitlementService
{
    Task<EntitlementStatus> GetStatusAsync(Guid userId, CancellationToken ct = default);

    /// <summary>True if the user has at least one AI credit.</summary>
    Task<bool> CanUseAiAsync(Guid userId, CancellationToken ct = default);

    /// <summary>Atomically decrements one credit. Returns false if no credit remained (race-safe).</summary>
    Task<bool> TrySpendAiUseAsync(Guid userId, CancellationToken ct = default);

    Task AddCreditsAsync(Guid userId, int credits, CancellationToken ct = default);
}

public sealed record EntitlementStatus(int CreditsRemaining);
```

- [ ] **Step 4: Rewrite `EntitlementService`**

Replace the entire contents of `src/Rb.Data/Billing/EntitlementService.cs`:

```csharp
using Microsoft.EntityFrameworkCore;
using Rb.Core.Billing;

namespace Rb.Data.Billing;

public sealed class EntitlementService(ResumeDbContext db) : IEntitlementService
{
    public async Task<EntitlementStatus> GetStatusAsync(Guid userId, CancellationToken ct = default)
    {
        var credits = await db.Users
            .Where(u => u.Id == userId)
            .Select(u => (int?)u.AiCreditsBalance)
            .FirstOrDefaultAsync(ct);

        return new EntitlementStatus(credits ?? 0);
    }

    public async Task<bool> CanUseAiAsync(Guid userId, CancellationToken ct = default) =>
        await db.Users.AnyAsync(u => u.Id == userId && u.AiCreditsBalance > 0, ct);

    public async Task<bool> TrySpendAiUseAsync(Guid userId, CancellationToken ct = default)
    {
        // Atomic single-credit decrement; the WHERE guard makes concurrent spends race-safe.
        var rows = await db.Users
            .Where(u => u.Id == userId && u.AiCreditsBalance > 0)
            .ExecuteUpdateAsync(s => s.SetProperty(u => u.AiCreditsBalance, u => u.AiCreditsBalance - 1), ct);

        return rows == 1;
    }

    public async Task AddCreditsAsync(Guid userId, int credits, CancellationToken ct = default)
    {
        if (credits <= 0) return;
        await db.Users
            .Where(u => u.Id == userId)
            .ExecuteUpdateAsync(s => s.SetProperty(u => u.AiCreditsBalance, u => u.AiCreditsBalance + credits), ct);
    }
}
```

- [ ] **Step 5: Trim `IPaymentProvider`**

In `src/Rb.Core/Billing/IPaymentProvider.cs`, remove the three subscription members:
`CreateSubscriptionCheckoutAsync`, `CreateRecurringSubscriptionAsync`, and `CancelSubscriptionAsync`
(and their XML-doc comments). Keep `CreateCreditPackCheckoutAsync`, `GetPaymentStatusAsync`,
`ProcessWebhookAsync`, and any shared types (`CheckoutSession`, `PaymentStatusResult`).

- [ ] **Step 6: Trim `MolliePaymentProvider`**

In `src/Rb.Api/Billing/MolliePaymentProvider.cs`:

1. Delete the methods `CreateSubscriptionCheckoutAsync`, `CreateRecurringSubscriptionAsync`, and `CancelSubscriptionAsync`.
2. Remove the `using Mollie.Api.Models.Subscription;` directive (now unused).
3. In `ProcessWebhookAsync`, delete the untracked-event renewal block (the `if (evt is null) { ... subscription_renewal ... }`) — replace it with an early return when `evt is null`:

```csharp
        // Unknown/untracked payment id — nothing to process (we only act on rows we created).
        if (evt is null)
        {
            _logger.LogWarning("Payment {PaymentId} has no tracked event row; ignoring", providerPaymentId);
            return;
        }
```

4. In the `switch (meta.Type)` block, delete the `case "subscription_upgrade":` branch entirely. Keep `case "credit_purchase":` and `default:`.
5. In the nested `MollieMetadata` class, remove the `public bool CreateRecurring { get; set; }` property.

(After this the provider no longer references `_billing.SubscriptionPriceMonthly`, `SubscriptionDisplayName`, `Subscription`, or `SubscriptionClient`. `_entitlements` is still used by the credit-purchase branch — keep it.)

- [ ] **Step 7: Update `BillingOptions`**

Replace the contents of `src/Rb.Core/Billing/BillingOptions.cs`:

```csharp
namespace Rb.Core.Billing;

/// <summary>Plan/tier configuration (bound from the "Billing" config section).</summary>
public sealed class BillingOptions
{
    public const string SectionName = "Billing";

    /// <summary>Free AI credits granted to a user on registration.</summary>
    public int WelcomeCredits { get; set; } = 3;

    public List<CreditPack> CreditPacks { get; set; } = new();
}

public sealed class CreditPack
{
    public string Id { get; set; } = string.Empty;     // e.g. "pack-10"
    public int Credits { get; set; }
    public decimal Price { get; set; }
    public string DisplayName { get; set; } = string.Empty;
}
```

- [ ] **Step 8: Slim `PlanInfo` and `BillingInfo` DTOs**

In `src/Rb.Contracts/Billing/BillingDtos.cs`, change the `PlanInfo` line to:

```csharp
public record PlanInfo(IReadOnlyList<CreditPackDto> CreditPacks);
```

In `src/Rb.Contracts/Auth/AuthDtos.cs`, change the `BillingInfo` line to:

```csharp
public record BillingInfo(int CreditsRemaining);
```

- [ ] **Step 9: Update `BillingController`**

In `src/Rb.Api/Controllers/BillingController.cs`:

1. Replace the `Plan()` action body with:

```csharp
    [HttpGet("plan")]
    public ActionResult<PlanInfo> Plan() => Ok(new PlanInfo(
        _billing.CreditPacks
            .Select(p => new CreditPackDto(p.Id, p.Credits, p.Price, p.DisplayName))
            .ToList()));
```

2. Delete the `Subscribe` action (`[HttpPost("subscribe")]` ... method) entirely.
3. Delete the `CancelSubscription` action (`[HttpPost("subscription/cancel")]` ... method) entirely.
4. Replace `BillingInfoAsync()` body with:

```csharp
    private async Task<BillingInfo> BillingInfoAsync()
    {
        var s = await entitlements.GetStatusAsync(me.UserId);
        return new BillingInfo(s.CreditsRemaining);
    }
```

5. Replace the `DescribeOrder` helper with credit-only labels:

```csharp
    private static string DescribeOrder(string eventType, int? credits) => eventType switch
    {
        "credit_purchase" => credits is { } c ? $"AI credit pack ({c} credits)" : "AI credit pack",
        _ => eventType,
    };
```

- [ ] **Step 10: Update `AuthController` — slim `BillingFor` + grant welcome credits**

In `src/Rb.Api/Controllers/AuthController.cs`:

1. Add `using Microsoft.Extensions.Options;` and `using Rb.Core.Billing;` (Billing is already imported).
2. Add a constructor parameter `IOptions<BillingOptions> billingOptions` to the primary constructor list.
3. In `Register`, change the user creation line to grant welcome credits:

```csharp
        var user = new User
        {
            Email = email,
            PasswordHash = hasher.Hash(req.Password),
            AiCreditsBalance = billingOptions.Value.WelcomeCredits,
        };
```

4. Replace `BillingFor` with:

```csharp
    private async Task<BillingInfo> BillingFor(Guid userId)
    {
        var s = await entitlements.GetStatusAsync(userId);
        return new BillingInfo(s.CreditsRemaining);
    }
```

- [ ] **Step 11: Update `appsettings.json` Billing section**

In `src/Rb.Api/appsettings.json`, replace the `"Billing"` object so it drops the subscription
keys and adds `WelcomeCredits` (keep the existing `CreditPacks` array unchanged):

```json
  "Billing": {
    "WelcomeCredits": 3,
    "CreditPacks": [
      { "id": "pack-10", "credits": 10, "price": 4.00, "displayName": "10 AI credits" },
      { "id": "pack-50", "credits": 50, "price": 15.00, "displayName": "50 AI credits" }
    ]
  },
```

- [ ] **Step 12: Grant welcome credits to the demo seed user**

In `src/Rb.Api/DevDataSeeder.cs`, find the demo-user creation (around line 33,
`user = new User { Id = Id("user"), Email = DemoEmail, PasswordHash = hasher.Hash(DemoPassword) };`)
and add the welcome balance so the seeded account can use AI immediately:

```csharp
            user = new User
            {
                Id = Id("user"),
                Email = DemoEmail,
                PasswordHash = hasher.Hash(DemoPassword),
                AiCreditsBalance = 3,
            };
```

- [ ] **Step 13: Run the entitlement tests — verify green**

Run: `dotnet test src/Rb.Tests/Rb.Tests.csproj`
Expected: `Passed!` — all 5 entitlement tests + the smoke test pass.

- [ ] **Step 14: Build the API project — verify it compiles**

Run: `dotnet build src/Rb.Api/Rb.Api.csproj`
Expected: `Build succeeded.` with 0 errors. (The admin services and the `Subscription` entity are
untouched in this task and still compile because the entity still exists.)

- [ ] **Step 15: Commit**

```bash
git add src/Rb.Core/Billing src/Rb.Data/Billing src/Rb.Api/Billing src/Rb.Contracts src/Rb.Api/Controllers/BillingController.cs src/Rb.Api/Controllers/AuthController.cs src/Rb.Api/appsettings.json src/Rb.Api/DevDataSeeder.cs src/Rb.Tests/EntitlementServiceTests.cs
git commit -m "feat: credits-only entitlement layer; remove subscription billing paths"
```

---

## Task 3: Prune subscriptions from admin reporting

**Files:**
- Modify: `src/Rb.Contracts/Admin/AdminDtos.cs`
- Modify: `src/Rb.Api/Services/Admin/AdminDashboardService.cs`
- Modify: `src/Rb.Api/Services/Admin/AdminBillingService.cs`
- Modify: `src/Rb.Api/Services/Admin/AdminUsersService.cs`

**Interfaces:**
- Consumes: `db.Users`, `db.PaymentEvents`, `db.CreditPurchases`, `db.AiUsage` (unchanged).
- Produces (record shapes after this task):
  - `AdminDashboardStats(int TotalUsers, int NewUsersThisMonth, int TotalTemplates, int SystemTemplates, int TotalVariants, int AiCallsToday, int AiCallsThisMonth, long InputTokensThisMonth, long OutputTokensThisMonth, decimal RevenueThisMonth, decimal RevenueTotal, string Environment, string Uptime, IReadOnlyList<AdminRecentUserDto> RecentUsers)`
  - `AdminRecentUserDto(Guid Id, string Email, DateTime CreatedAt, int AiCreditsBalance)`
  - `AdminUserListItemDto(Guid Id, string Email, DateTime CreatedAt, int AiCreditsBalance, int AiCallsThisMonth)`
  - `AdminUserDetailDto(Guid Id, string Email, DateTime CreatedAt, int AiCreditsBalance, string? PaymentCustomerId, int ProfileCount, int VariantCount, int TemplateCount, long AiCallsTotal, long InputTokensTotal, long OutputTokensTotal, IReadOnlyList<AdminAiUsageRowDto> RecentAiUsage, IReadOnlyList<AdminCreditPurchaseDto> RecentPurchases)`
  - `AdminBillingOverview(decimal RevenueThisMonth, decimal RevenueTotal, int CreditPurchasesThisMonth, int CreditsSoldThisMonth, int AiCallsThisMonth, long InputTokensThisMonth, long OutputTokensThisMonth, IReadOnlyList<AdminAiUsageByKeyDto> UsageByFeature, IReadOnlyList<AdminAiUsageByKeyDto> UsageByModel, IReadOnlyList<AdminRecentPaymentDto> RecentPayments)`

- [ ] **Step 1: Slim the admin DTOs**

In `src/Rb.Contracts/Admin/AdminDtos.cs`:

1. `AdminDashboardStats`: remove the `int ActiveSubscriptions,` line.
2. `AdminRecentUserDto`: remove `bool IsPaid,` →
   `public record AdminRecentUserDto(Guid Id, string Email, DateTime CreatedAt, int AiCreditsBalance);`
3. `AdminUserListItemDto`: remove `string? SubscriptionStatus,` and `DateTime? CurrentPeriodEnd,` →
   ```csharp
   public record AdminUserListItemDto(
       Guid Id,
       string Email,
       DateTime CreatedAt,
       int AiCreditsBalance,
       int AiCallsThisMonth);
   ```
4. `AdminUserDetailDto`: remove `string? SubscriptionStatus,`, `DateTime? CurrentPeriodStart,`,
   `DateTime? CurrentPeriodEnd,`, and `DateTime? CanceledAt,` (keep `string? PaymentCustomerId,`).
5. `AdminBillingOverview`: remove `int ActiveSubscriptions,`, `int PastDueSubscriptions,`, and
   `int CanceledSubscriptions,` (the first three fields).

- [ ] **Step 2: Update `AdminDashboardService`**

In `src/Rb.Api/Services/Admin/AdminDashboardService.cs`:

1. Delete the line `var activeSubscriptions = await db.Subscriptions.CountAsync(s => s.Status == SubscriptionStatus.Active, ct);`.
2. In the `recentUsers` projection, change the `AdminRecentUserDto` construction to drop the `IsPaid` argument:

```csharp
            .Select(u => new AdminRecentUserDto(
                u.Id,
                u.Email,
                u.CreatedAt,
                u.AiCreditsBalance))
```

3. In the final `return new AdminDashboardStats(...)`, remove the `activeSubscriptions` argument
   (it sat between `newUsersThisMonth` and `totalTemplates`).
4. Remove the now-unused `using Rb.Core.Entities.Billing;` if the compiler flags it.

- [ ] **Step 3: Update `AdminBillingService`**

In `src/Rb.Api/Services/Admin/AdminBillingService.cs`:

1. Delete the `subsByStatus` query block (the `await db.Subscriptions.GroupBy(...)...ToDictionaryAsync(...)`).
2. In `return new AdminBillingOverview(...)`, remove the first three arguments
   (`subsByStatus.GetValueOrDefault(SubscriptionStatus.Active)`, `...PastDue`, `...Canceled`) so the
   call now starts with `revenueThisMonth`.
3. Remove the now-unused `using Rb.Core.Entities.Billing;` only if the compiler reports it unused
   (note `PaymentEventStatus` / `CreditPurchaseStatus` also live in that namespace — keep the using if they are still referenced).

- [ ] **Step 4: Update `AdminUsersService`**

In `src/Rb.Api/Services/Admin/AdminUsersService.cs`:

1. In `ListAsync`, remove the `SubStatus` and `PeriodEnd` members from the anonymous `.Select(...)`
   projection (lines with `SubStatus = u.Subscription != null ...` and `PeriodEnd = ...`).
2. Change the `AdminUserListItemDto` construction to:

```csharp
            .Select(u => new AdminUserListItemDto(
                u.Id, u.Email, u.CreatedAt, u.AiCreditsBalance,
                callsByUser.GetValueOrDefault(u.Id)))
```

3. In `GetAsync`, remove `.Include(u => u.Subscription)` from the user query.
4. Delete the `var sub = user.Subscription;` line.
5. In `return new AdminUserDetailDto(...)`, remove the four subscription arguments
   (`sub?.Status.ToString()`, `sub?.CurrentPeriodStart`, `sub?.CurrentPeriodEnd`, `sub?.CanceledAt`)
   so the call goes straight from `user.PaymentCustomerId` to `profileCount`.

- [ ] **Step 5: Build the API — verify it compiles**

Run: `dotnet build src/Rb.Api/Rb.Api.csproj`
Expected: `Build succeeded.` 0 errors. (The `Subscription` entity still exists but is now
referenced nowhere outside its own definition + DbContext.)

- [ ] **Step 6: Commit**

```bash
git add src/Rb.Contracts/Admin/AdminDtos.cs src/Rb.Api/Services/Admin
git commit -m "refactor: drop subscription fields from admin reporting"
```

---

## Task 4: Delete the `Subscription` entity and DbContext mapping

**Files:**
- Delete: `src/Rb.Core/Entities/Billing/Subscription.cs`
- Modify: `src/Rb.Core/Entities/User.cs`
- Modify: `src/Rb.Data/ResumeDbContext.cs`

**Interfaces:**
- Produces: `User` with no `Subscription` navigation; `ResumeDbContext` with no `Subscriptions` DbSet.

- [ ] **Step 1: Delete the entity file**

Run: `git rm src/Rb.Core/Entities/Billing/Subscription.cs`
Expected: `rm 'src/Rb.Core/Entities/Billing/Subscription.cs'`

- [ ] **Step 2: Remove the nav property from `User`**

In `src/Rb.Core/Entities/User.cs`, delete:

```csharp
    /// <summary>The user's subscription, if any (0..1).</summary>
    public Subscription? Subscription { get; set; }
```

If the `using Rb.Core.Entities.Billing;` is now unused, leave it only if other members
(`AiCreditsBalance`/`PaymentCustomerId` are plain types) need it — they don't, so remove the using
if the compiler warns.

- [ ] **Step 3: Remove the DbContext DbSet + model config**

In `src/Rb.Data/ResumeDbContext.cs`:

1. Delete the `public DbSet<Subscription> Subscriptions => Set<Subscription>();` line.
2. In the `b.Entity<User>(...)` block, delete the `e.HasOne(x => x.Subscription)...OnDelete(DeleteBehavior.Cascade);` fluent chain.
3. Delete the entire `b.Entity<Subscription>(e => { ... });` configuration block.

- [ ] **Step 4: Build the whole solution + run tests**

Run: `dotnet build ResumeBuilder.sln`
Expected: `Build succeeded.` 0 errors across all projects.

Run: `dotnet test src/Rb.Tests/Rb.Tests.csproj`
Expected: `Passed!` (the SQLite fixture's `EnsureCreated` now builds a schema with no Subscriptions table).

- [ ] **Step 5: Commit**

```bash
git add src/Rb.Core/Entities/User.cs src/Rb.Data/ResumeDbContext.cs
git commit -m "refactor: remove Subscription entity and DbContext mapping"
```

---

## Task 5: EF migration to drop the Subscriptions table

**Files:**
- Create (generated): `src/Rb.Data/Migrations/<timestamp>_RemoveSubscriptions.cs` (+ `.Designer.cs`)
- Modify (generated): `src/Rb.Data/Migrations/ResumeDbContextModelSnapshot.cs`

**Interfaces:**
- Consumes: the updated `ResumeDbContext` model from Task 4.

- [ ] **Step 1: Ensure the EF tools are available**

Run: `dotnet tool install --global dotnet-ef --version 8.0.11` (skip if already installed; if present you'll see "already installed").
Verify: `dotnet ef --version` → reports an 8.0.x version.

- [ ] **Step 2: Generate the migration**

Run: `dotnet ef migrations add RemoveSubscriptions --project src/Rb.Data --startup-project src/Rb.Api`
Expected: `Done.` and a new `*_RemoveSubscriptions.cs` under `src/Rb.Data/Migrations/`.

- [ ] **Step 3: Verify the migration drops the table**

Open the generated `*_RemoveSubscriptions.cs`. Confirm `Up()` contains
`migrationBuilder.DropTable(name: "Subscriptions");` and `Down()` recreates it.
Expected: a clean drop with no unintended changes to other tables. If `Up()` is empty or touches
unrelated tables, stop and report (the model snapshot may be out of sync).

- [ ] **Step 4: Apply the migration to the dev database**

Ensure the Postgres dev container is up (`docker ps` shows `resumebuilder-db` healthy).
Run: `dotnet ef database update --project src/Rb.Data --startup-project src/Rb.Api`
Expected: `Applying migration '<timestamp>_RemoveSubscriptions'.` then `Done.`

- [ ] **Step 5: Confirm the table is gone**

Run: `docker exec resumebuilder-db psql -U resumebuilder -d resumebuilder -c "\dt \"Subscriptions\""`
Expected: `Did not find any relation named "Subscriptions".`

- [ ] **Step 6: Commit**

```bash
git add src/Rb.Data/Migrations
git commit -m "feat: migration to drop Subscriptions table"
```

---

## Task 6: Update the webapp frontend

**Files:**
- Modify: `frontend/packages/webapp/src/auth/authStore.ts`
- Modify: `frontend/packages/webapp/src/components/AppLayout.tsx`
- Modify: `frontend/packages/webapp/src/lib/billing.ts`
- Modify: `frontend/packages/webapp/src/pages/account/AccountBilling.tsx`
- Modify: `frontend/packages/webapp/src/pages/account/AccountOverview.tsx`
- Modify: `frontend/packages/webapp/src/pages/account/AccountOrders.tsx`
- Modify: `frontend/packages/webapp/src/pages/VariantWorkspace.tsx`

**Interfaces:**
- Consumes: `/api/v1/billing/plan` now returns `{ creditPacks }` only; `BillingInfo` is `{ creditsRemaining }`.

- [ ] **Step 1: Slim the `BillingInfo` type in the auth store**

In `frontend/packages/webapp/src/auth/authStore.ts`, change the `BillingInfo` interface to drop
`isPaid`, `subscriptionStatus`, and `currentPeriodEnd`, keeping only:

```ts
export interface BillingInfo {
  creditsRemaining: number
}
```

- [ ] **Step 2: Simplify the header credits chip**

In `frontend/packages/webapp/src/components/AppLayout.tsx`, replace the chip props that branch on
`isPaid` (around lines 96–98) with an always-credits chip:

```tsx
                        color="default"
                        variant="outlined"
                        label={`${user.billing?.creditsRemaining ?? 0} AI credits`}
```

- [ ] **Step 3: Update the billing API client**

In `frontend/packages/webapp/src/lib/billing.ts`:

1. Change the `PlanInfo` interface to:

```ts
export interface PlanInfo {
  creditPacks: CreditPack[]
}
```

2. Remove the `subscribe` and `cancelSubscription` members from the `billingApi` object, leaving
   `plan`, `status`, `buyCredits`, and `verify`.

- [ ] **Step 4: Rewrite the account billing page**

Replace the contents of `frontend/packages/webapp/src/pages/account/AccountBilling.tsx`:

```tsx
import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress,
  Divider, Stack, Typography,
} from '@mui/material'
import { billingApi } from '../../lib/billing'
import { useAuth } from '../../auth/authStore'

const PENDING_KEY = 'rb.pendingPayment'

export default function AccountBilling() {
  const { user, refreshMe } = useAuth()
  const billing = user?.billing
  const planQ = useQuery({ queryKey: ['billing-plan'], queryFn: billingApi.plan })

  const [busy, setBusy] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null)

  // After returning from Mollie, finalise the stashed payment (webhook fallback for local dev).
  useEffect(() => {
    const pid = localStorage.getItem(PENDING_KEY)
    if (!pid) return
    localStorage.removeItem(PENDING_KEY)
    setVerifying(true)
    billingApi
      .verify(pid)
      .then(async () => {
        await refreshMe()
        setBanner({ kind: 'success', text: 'Payment confirmed. Your AI credits are updated.' })
      })
      .catch((e: unknown) => setBanner({ kind: 'error', text: e instanceof Error ? e.message : 'Payment could not be verified.' }))
      .finally(() => setVerifying(false))
  }, [refreshMe])

  async function startCheckout(action: () => Promise<{ paymentId: string; checkoutUrl: string }>) {
    setBusy(true)
    setBanner(null)
    try {
      const res = await action()
      localStorage.setItem(PENDING_KEY, res.paymentId)
      window.location.href = res.checkoutUrl
    } catch (e: unknown) {
      setBanner({ kind: 'error', text: e instanceof Error ? e.message : 'Could not start checkout.' })
      setBusy(false)
    }
  }

  // Return to the billing tab after the Mollie redirect so the verify effect runs.
  const returnUrl = `${window.location.origin}/account/billing`

  return (
    <Box>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Resume building is free. AI features (crafting sections and generating resumes from a job
        description) each use one AI credit. Buy a pack whenever you need more.
      </Typography>

      {verifying && (
        <Alert severity="info" sx={{ mb: 2 }} icon={<CircularProgress size={18} />}>
          Confirming your payment…
        </Alert>
      )}
      {banner && (
        <Alert severity={banner.kind} sx={{ mb: 2 }} onClose={() => setBanner(null)}>
          {banner.text}
        </Alert>
      )}

      {/* Current balance */}
      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="overline" color="text.secondary">Your AI credits</Typography>
          <Stack direction="row" spacing={2} alignItems="center" sx={{ mt: 1 }}>
            <Chip variant="outlined" label={`${billing?.creditsRemaining ?? 0} AI credits`} />
          </Stack>
        </CardContent>
      </Card>

      {planQ.isLoading && <CircularProgress />}
      {planQ.data && (
        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" fontWeight={700}>AI credit packs</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Pay as you go — each AI generation uses one credit.
            </Typography>
            <Divider sx={{ my: 1 }} />
            <Stack spacing={1}>
              {planQ.data.creditPacks.map((pack) => (
                <Stack key={pack.id} direction="row" alignItems="center" spacing={2}>
                  <Typography sx={{ flexGrow: 1 }}>{pack.displayName}</Typography>
                  <Typography color="text.secondary">€{pack.price.toFixed(2)}</Typography>
                  <Button
                    size="small"
                    variant="outlined"
                    disabled={busy}
                    onClick={() => startCheckout(() => billingApi.buyCredits(pack.id, returnUrl))}
                  >
                    Buy
                  </Button>
                </Stack>
              ))}
            </Stack>
          </CardContent>
        </Card>
      )}
    </Box>
  )
}
```

- [ ] **Step 5: Update the account overview**

In `frontend/packages/webapp/src/pages/account/AccountOverview.tsx`, remove the subscription chip
and the renews/expires line (the `billing?.isPaid ? <Chip ... 'Subscribed' ...` block and the
`billing?.isPaid && billing.currentPeriodEnd && (...)` block). Render the credits chip
unconditionally in their place:

```tsx
          <Chip variant="outlined" label={`${billing?.creditsRemaining ?? 0} AI credits`} />
```

(Keep the surrounding layout/imports; if `Chip` was only used in the removed branch, it is still
used here.)

- [ ] **Step 6: Reword the orders empty state**

In `frontend/packages/webapp/src/pages/account/AccountOrders.tsx` (line ~67), change the empty-state
description:

```tsx
    return <EmptyState title="No orders yet" description="Your AI credit-pack purchases will appear here." />
```

- [ ] **Step 7: Reword the AI gate message**

In `frontend/packages/webapp/src/pages/VariantWorkspace.tsx` (line ~312), change the copy:

```tsx
            AI features use AI credits. Buy a credit pack to continue.
```

- [ ] **Step 8: Type-check / build the webapp**

Run: `cd frontend && pnpm --filter @resumebuilder/webapp build`
Expected: `tsc` + `vite build` succeed with no type errors (the slimmed `BillingInfo` / `PlanInfo`
types compile across all call sites).

- [ ] **Step 9: Commit**

```bash
git add frontend/packages/webapp/src
git commit -m "feat: webapp credits-only billing UI; drop subscription"
```

---

## Task 7: Update the admin frontend

**Files:**
- Modify: `frontend/packages/admin/src/services/adminApi.ts`
- Modify: `frontend/packages/admin/src/pages/DashboardPage.tsx`
- Modify: `frontend/packages/admin/src/pages/BillingPage.tsx`
- Modify: `frontend/packages/admin/src/pages/UsersPage.tsx`
- Modify: `frontend/packages/admin/src/pages/UserDetailPage.tsx`

**Interfaces:**
- Consumes: the slimmed admin API responses from Task 3.

- [ ] **Step 1: Slim the admin API types**

In `frontend/packages/admin/src/services/adminApi.ts`:

1. `RecentUser`: remove `isPaid: boolean;` →
   `export interface RecentUser { id: string; email: string; createdAt: string; aiCreditsBalance: number }`
2. `DashboardStats`: remove `activeSubscriptions: number` from the interface.
3. The user list-item interface (line ~39): remove `subscriptionStatus: string | null;` and
   `currentPeriodEnd: string | null;` (keep `aiCallsThisMonth: number`).
4. The user-detail interface (line ~45): remove `subscriptionStatus`, `currentPeriodStart`,
   `currentPeriodEnd`, and `canceledAt`.
5. The billing-overview interface (line ~60): remove `activeSubscriptions`, `pastDueSubscriptions`,
   and `canceledSubscriptions`.

- [ ] **Step 2: Update the dashboard page**

In `frontend/packages/admin/src/pages/DashboardPage.tsx`:

1. Delete the `<Grid item ...><StatCard label="Active subscriptions" value={data.activeSubscriptions} /></Grid>` (line ~38).
2. In the recent-users table, replace the `isPaid` Paid/Free chip cell (line ~65) with the credit balance:

```tsx
                  <TableCell align="right">{u.aiCreditsBalance}</TableCell>
```

   Update the corresponding column header text from the paid/status label to `Credits`.

- [ ] **Step 3: Update the admin billing page**

In `frontend/packages/admin/src/pages/BillingPage.tsx`, delete the "Active subscriptions" stat card
(line ~48). The remaining cards (revenue, credit packs sold, AI calls) stay; adjust the grid `md`
sizing if you want them to fill the row (optional — leaving them is fine).

- [ ] **Step 4: Update the users list page**

In `frontend/packages/admin/src/pages/UsersPage.tsx`:

1. Remove the `<TableCell align="right">Subscription</TableCell>` header (line ~47).
2. Remove the matching body cell that renders `u.subscriptionStatus` (the `<Chip ... />` / `'—'`
   block around lines 58–60).

- [ ] **Step 5: Update the user detail page**

In `frontend/packages/admin/src/pages/UserDetailPage.tsx`, delete the entire "Subscription" section
(the `<Typography ...>Subscription</Typography>` heading and the `Status` / `Current period` /
`Canceled at` `<Field>` rows, lines ~60–67). Leave the credits and payment-customer fields intact.

- [ ] **Step 6: Type-check / build the admin app**

Run: `cd frontend && pnpm --filter @resumebuilder/admin build`
Expected: `tsc` + `vite build` succeed with no type errors.

- [ ] **Step 7: Commit**

```bash
git add frontend/packages/admin/src
git commit -m "feat: admin UI drop subscription stats and fields"
```

---

## Task 8: Full verification and dev restart

**Files:** none (verification only).

- [ ] **Step 1: Build the whole backend solution**

Run: `dotnet build ResumeBuilder.sln`
Expected: `Build succeeded.` 0 errors, 0 warnings introduced by this work.

- [ ] **Step 2: Run all backend tests**

Run: `dotnet test ResumeBuilder.sln`
Expected: `Passed!` — all entitlement + smoke tests pass.

- [ ] **Step 3: Build both frontends**

Run: `cd frontend && pnpm -r build`
Expected: both `@resumebuilder/webapp` and `@resumebuilder/admin` build with no type errors.

- [ ] **Step 4: Restart the API and confirm clean startup + seed**

Stop the running API dev task, then run `dotnet run --project src/Rb.Api` (background) and watch the log.
Expected: migration already applied, `Application started`, no errors from `DevDataSeeder`.

- [ ] **Step 5: Smoke-test welcome credits via the API**

Register a fresh user and confirm the welcome grant:

```bash
curl -s -X POST http://localhost:5080/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"welcome-test@example.com","password":"secret123","fullName":"Welcome Test"}'
```

Expected: JSON `AuthResponse` whose `user.billing.creditsRemaining` is `3` (and no `isPaid` /
`subscriptionStatus` fields present).

- [ ] **Step 6: Smoke-test the plan endpoint**

```bash
curl -s http://localhost:5080/api/v1/billing/plan
```

Expected: JSON with a `creditPacks` array and **no** `subscriptionPriceMonthly` /
`subscriptionDisplayName` keys.

- [ ] **Step 7: Manual UI check**

Open http://localhost:5173, log in as the demo user (`bas@example.com` / `secret123`), and verify:
- The header chip shows `N AI credits` (no "Subscribed").
- `/account/billing` shows the credits balance + credit packs only (no subscription card / cancel button).
- `/account` overview shows credits only.
Expected: all of the above; no console errors referencing missing `isPaid` / `subscriptionStatus`.

- [ ] **Step 8: Final commit (if any verification tweaks were needed)**

```bash
git add -A
git commit -m "chore: verify credits-only billing end-to-end"
```

(If nothing changed in this task, skip the commit.)

---

## Self-Review Notes

- **Spec coverage:** §1 entitlement → Task 2; §2 provider → Task 2; §3 controller/DTOs → Task 2;
  §4 entity/schema → Tasks 4 & 5; §5 welcome credits → Task 2 (config/register/seed); §6 admin →
  Tasks 3 & 7; §7 webapp → Task 6. Testing section → Tasks 1, 2, 8.
- **Downstream:** `feat/anthropic-ai` reconciliation against the slimmed `EntitlementStatus` is
  out of scope here (noted in the spec); no entitlement call sites exist on `master`.
- **Build-green boundaries:** Task 2 leaves the `Subscription` entity in place (admin still
  references it) so the API compiles; Task 3 removes admin references; Task 4 then deletes the
  entity — each boundary builds.

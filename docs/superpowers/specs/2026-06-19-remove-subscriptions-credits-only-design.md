# Remove subscriptions → credits-only billing

**Date:** 2026-06-19
**Status:** Approved, ready for planning

## Goal

Drop the recurring "Pro" subscription entirely. AI features become **purely pay-as-you-go
with AI credits**. New users receive a small free credit grant so they can try AI before
buying.

This is a pre-launch WIP with no real subscribers and no production data to preserve, so the
teardown is a **full removal** — entity, table, code paths, UI, and reporting — not a soft
disable. No subscription remnants are kept "for legacy".

## Decisions

- **Full teardown** (remove the `Subscription` entity + table via EF migration).
- **Welcome credits**: new signups get `BillingOptions.WelcomeCredits` (default **3**) credits.
- No legacy tolerance: subscription event-type labels are removed, not kept.

## Out of scope

- Credit-pack pricing and the credit purchase flow (unchanged).
- `PaymentEvent` / `CreditPurchase` tables (kept — credits still use them).
- `User.AiCreditsBalance` and `User.PaymentCustomerId` (kept — credit purchases need the
  Mollie customer).
- The `feat/anthropic-ai` worktree (separate reconciliation; see Downstream impact).

## Design

### 1. Entitlement layer — `Rb.Core.Billing`, `Rb.Data.Billing`

- `EntitlementStatus` collapses from `(bool IsPaid, int CreditsRemaining, string
  SubscriptionStatus, DateTime? CurrentPeriodEnd)` to **`(int CreditsRemaining)`**.
- `IEntitlementService`: remove `ActivateSubscriptionAsync`, `ExtendSubscriptionAsync`,
  `CancelSubscriptionAsync`. Keep `GetStatusAsync`, `CanUseAiAsync`, `TrySpendAiUseAsync`,
  `AddCreditsAsync`.
- `EntitlementService`:
  - `GetStatusAsync` — no `Include(Subscription)`; return credit balance only.
  - `CanUseAiAsync` — `user.AiCreditsBalance > 0`.
  - `TrySpendAiUseAsync` — drop the "unlimited under active subscription" short-circuit; always
    the atomic single-credit decrement (the `WHERE balance > 0` guard keeps it race-safe).

### 2. Payment provider — `IPaymentProvider`, `MolliePaymentProvider`

- Remove `CreateSubscriptionCheckoutAsync`, `CreateRecurringSubscriptionAsync`,
  `CancelSubscriptionAsync`, and the `SubscriptionClient` usage / `using
  Mollie.Api.Models.Subscription;`.
- `ProcessWebhookAsync`: keep only the `credit_purchase` branch. Remove the
  `subscription_upgrade` and `subscription_renewal` branches and the untracked-event
  (renewal) path.
- `MollieMetadata`: drop `CreateRecurring`. `Type` is now always `credit_purchase`.

### 3. Billing controller + DTOs — `BillingController`, `BillingDtos`, `AuthDtos`

- Remove `POST /api/v1/billing/subscribe` and `POST /api/v1/billing/subscription/cancel`.
- `PlanInfo` → `(IReadOnlyList<CreditPackDto> CreditPacks)` only (drop
  `SubscriptionPriceMonthly`, `SubscriptionDisplayName`).
- `BillingInfo` (used by `/auth/me`, `/billing/status`, `AppLayout`, `AccountOverview`) →
  `(int CreditsRemaining)` only.
- `Orders` / `Order`: `DescribeOrder` drops the `subscription_upgrade` / `subscription_renewal`
  cases, leaving `credit_purchase` + default.

### 4. Entity / schema — `Rb.Core.Entities`, `Rb.Data`

- Delete `Subscription.cs` (the `Subscription` entity **and** the `SubscriptionStatus` enum).
- `User`: remove the `Subscription` nav property. Keep `AiCreditsBalance`, `PaymentCustomerId`.
- `ResumeDbContext`: remove `DbSet<Subscription>` and its model configuration.
- New EF migration `RemoveSubscriptions` dropping the `Subscriptions` table.

### 5. Welcome credits — `BillingOptions`, `AuthController`, `DevDataSeeder`, config

- `BillingOptions`: add `int WelcomeCredits { get; set; } = 3;`. Remove
  `SubscriptionPriceMonthly`, `SubscriptionDisplayName`.
- Add `"WelcomeCredits": 3` to the `Billing` config section (`appsettings.json`); remove the
  subscription price/name keys from `appsettings.json` and `appsettings.Development.json`.
- `AuthController.Register`: set `AiCreditsBalance = options.WelcomeCredits` on the new user
  (inject `IOptions<BillingOptions>`). `BillingFor` constructs the slimmed `BillingInfo`.
- `DevDataSeeder`: demo user gets the welcome credits too.

### 6. Admin reporting — services, DTOs, admin UI

- `AdminBillingService` / `AdminBillingOverview`: drop the three subscription counts
  (`ActiveSubscriptions`, `PastDueSubscriptions`, `CanceledSubscriptions`) and the
  `subsByStatus` query. Revenue (from `PaymentEvents`) is unchanged.
- `AdminDashboardService` / `AdminDashboardStats`: drop `ActiveSubscriptions`.
  `AdminRecentUserDto` drops `IsPaid`.
- `AdminUsersService` / `AdminUserListItemDto` + `AdminUserDetailDto`: drop
  `SubscriptionStatus`, `CurrentPeriodStart`, `CurrentPeriodEnd`, `CanceledAt`.
- Admin frontend: `BillingPage.tsx` (subscription stat card), the Users list/detail pages, and
  the admin API types lose those fields.

### 7. Webapp frontend

- `auth/authStore.ts`: `BillingInfo` type drops `isPaid`, `subscriptionStatus`,
  `currentPeriodEnd`; keep `creditsRemaining`.
- `components/AppLayout.tsx`: header chip always shows `${creditsRemaining} AI credits` (remove
  the `isPaid ? 'Subscribed' : …` branch).
- `lib/billing.ts`: `PlanInfo` type drops subscription fields; remove `subscribe` and
  `cancelSubscription`.
- `pages/account/AccountBilling.tsx`: remove the subscription card, the "Subscribed" chip, the
  cancel-subscription button, and the renews/expires line. Keep the credit-balance chip and the
  credit-pack card. Reword the intro copy to "AI features use credits" (no subscription mention).
- `pages/account/AccountOverview.tsx`: remove the subscribed chip and period-end line; show the
  credit balance only.
- `pages/account/AccountOrders.tsx`: reword the empty-state copy (drop "subscription and").
- `pages/VariantWorkspace.tsx`: reword the AI-gate message (drop "active subscription or").

## Data flow (after)

1. User registers → granted `WelcomeCredits` credits.
2. User triggers an AI feature → `CanUseAiAsync` checks `balance > 0`; on success
   `TrySpendAiUseAsync` decrements one credit atomically.
3. Out of credits → user buys a pack → Mollie one-off payment → webhook (or dev verify
   fallback) → `AddCreditsAsync`.

## Downstream impact

- **`feat/anthropic-ai` worktree** consumes `CanUseAiAsync` / `TrySpendAiUseAsync` and
  `EntitlementStatus`. Its reconciliation must adopt the slimmed `EntitlementStatus` shape
  (credits only). No entitlement call sites exist on `master`, so nothing breaks here.
- **Running dev DB**: the `RemoveSubscriptions` migration must be applied; `DevDataSeeder`
  reruns clean.

## Testing

- Backend: unit-test `EntitlementService` — `CanUseAiAsync` false at 0 credits / true above 0;
  `TrySpendAiUseAsync` decrements and is race-safe; `GetStatusAsync` returns the balance.
  Verify the solution builds and existing tests pass.
- Migration: apply against the dev DB; confirm the `Subscriptions` table is dropped and the API
  starts + seeds cleanly.
- Frontend: `pnpm -r build` (tsc) passes with the slimmed `BillingInfo` / `PlanInfo` types;
  manually verify the account billing page shows credits + packs only, the header chip shows
  credits, and the AI-gate / orders copy reads correctly.

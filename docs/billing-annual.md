# Annual billing — pay 10 months, get 12

Added Dec 2026. Growth (`standard`) and Plus (`premium`) can be billed monthly or yearly.

| Plan | Monthly | Annual (2 months free) |
|---|---|---|
| Growth (`standard`) | $39.99 | $399.90 |
| Plus (`premium`) | $99.99 | $999.90 |

The tier keys do not change and there is no DB migration: the `subscriptions` row still carries
only `tier` / `status` / `current_period_end`. The cadence lives in Stripe (the subscription's
first item price) and in the checkout/subscription `metadata.interval` (`month` | `year`).

## Env vars

```
STRIPE_PRICE_STANDARD_YEAR=   # yearly Growth price id (39990 cents, interval year)
STRIPE_PRICE_PREMIUM_YEAR=    # yearly Plus price id   (99990 cents, interval year)
```

Both are optional. When a yearly id is empty, `priceIdFor(tier, "year")` falls back to the monthly
price and `resolveInterval()` records `month` in metadata, so the UI never claims an annual charge
that did not happen. Create the prices in the Lompoc Locals Stripe account (never Kreatip's), then
set the two vars in Vercel production env.

## Where it shows

- `lib/stripe.ts` — `BillingInterval`, `ANNUAL_MONTHS_FREE`, `yearPriceId` / `yearPrice` on each
  tier, `priceIdFor`, `displayPrice`, `resolveInterval`, `tierFromAnyPriceId`, `intervalFromPriceId`.
- Business signup wizard step 2 — Monthly / Annual toggle; `?interval=year` preselects annual
  (same pattern as `?plan=plus`). Hidden `interval` field → `businessSignupSubmitAction`.
- `/signup?plan=standard&interval=year` — the short signup form carries `checkoutInterval`.
- `/partners` pricing block — "or $399.90/year — 2 months free" links to
  `/signup/business?plan=growth&interval=year`.
- Dashboard → Billing — toggle above the plan grid; the current-plan card reads the live
  subscription from Stripe and shows `/yr` when the first item price bills yearly. A paying
  monthly member sees "Switch to annual — 2 months free" on their current tier.

## In-place switch (no second subscription)

`POST /api/stripe/checkout` with `{ tier, interval }`:

- No live subscription → Stripe Checkout as before (with `interval` in both metadata objects).
- Row has a real `stripeSubscriptionId` with status `active` or `past_due` → the existing
  subscription is updated in place: `items[0].price = target`, `proration_behavior: always_invoice`,
  `billing_cycle_anchor: now`, `payment_behavior: error_if_incomplete`, `cancel_at_period_end: false`.
  The prorated difference is charged immediately and the cycle restarts today. Response
  `{ switched: true }` → client reloads `/dashboard/billing?switched=1`.
- Already on the target price → `{ switched: false, same: true }` (no charge).
- Card declined (Stripe 402 / `StripeCardError`) → HTTP 402 `{ error: "payment_failed" }`; nothing
  changes in Stripe or the DB, the client tells them to update the card via Manage subscription.
- If Stripe says the subscription is already `canceled`, the route falls through to a fresh Checkout.

The webhook maps monthly and yearly price ids back to their tier via `tierFromAnyPriceId`, so a
portal-side switch still lands on the right tier.

## Checks

`/api/admin/stripe-prices` also returns `standard_year` / `premium_year` when the env ids are set.
`scripts/check-production.mjs` requires those to be 39990 / 99990 with interval `year`; when the
keys are absent the annual check is skipped, not failed.

## Known simplification

MRR scripts and the cron MRR SQL still count every paying member at the monthly list price
($39.99 / $99.99) regardless of cadence. An annual member contributes 12 × monthly to "MRR" while
cash arrives once a year. Revisit when there are enough annual members for it to matter.

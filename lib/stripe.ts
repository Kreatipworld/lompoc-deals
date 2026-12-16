import Stripe from "stripe"

// Singleton Stripe client — server-side only
if (!process.env.STRIPE_SECRET_KEY) {
  // Allow missing key at build time; will throw at runtime if used
  console.warn("STRIPE_SECRET_KEY is not set — billing features will not work")
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? "sk_test_placeholder", {
  apiVersion: "2025-03-31.basil",
  typescript: true,
})

/**
 * Returns the customer id only if it exists (and isn't deleted) in THIS Stripe
 * account, else null. Stored ids can go stale — e.g. the 2026-07 migration to
 * the dedicated Lompoc Locals account orphaned every previously saved customer.
 * Callers treat null as "mint a fresh customer" so billing self-heals.
 */
export async function validStripeCustomerId(
  id: string | null | undefined
): Promise<string | null> {
  if (!id) return null
  try {
    const customer = await stripe.customers.retrieve(id)
    return customer.deleted ? null : customer.id
  } catch {
    return null
  }
}

// Billing cadence. Annual = pay 10 months, get 12 ("2 months free").
export type BillingInterval = "month" | "year"
export const ANNUAL_MONTHS_FREE = 2

// Subscription tier config.
// NOTE: enum keys stay free/standard/premium (no DB migration); `name` carries
// the customer-facing plan name (Free / Growth / Plus). `price` / `yearPrice`
// are DISPLAY only — the actually-charged amount lives in the Stripe Price
// objects referenced by `priceId` / `yearPriceId` (env STRIPE_PRICE_*), which
// must be set to match in the Stripe dashboard ($39.99/mo or $399.90/yr for
// standard/Growth, $99.99/mo or $999.90/yr for premium/Plus).
export const TIERS = {
  free: {
    name: "Free",
    priceId: process.env.STRIPE_PRICE_FREE ?? "",
    yearPriceId: "",
    price: 0,
    yearPrice: 0,
    dealLimit: 0, // Free is listing-only — deals start on Growth
    canViewAnalytics: false,
    canViewTrafficSources: false,
    canViewTrends: false,
    canShowSocialLinks: false,
    canListRealEstate: false,
    priorityRanking: false,
    featuredOnHomepage: false,
    features: [
      "Business profile page",
      "Logo + cover photo",
      "Map pin + directory listing",
      "Show up in local search",
      "Contact info & hours",
    ],
  },
  standard: {
    name: "Growth",
    priceId: process.env.STRIPE_PRICE_STANDARD ?? "",
    yearPriceId: process.env.STRIPE_PRICE_STANDARD_YEAR ?? "",
    price: 39.99,
    yearPrice: 399.9,
    dealLimit: 5,
    canViewAnalytics: true,
    canViewTrafficSources: true,
    canViewTrends: true,
    canShowSocialLinks: true,
    canListRealEstate: false,
    priorityRanking: false,
    featuredOnHomepage: false,
    features: [
      "Everything in Free",
      "Featured in the weekly community digest",
      "Analytics: visits, where people found you, real-world actions",
      "Social links + Google reviews",
      "Post & showcase up to 5 deals",
    ],
  },
  premium: {
    name: "Plus",
    priceId: process.env.STRIPE_PRICE_PREMIUM ?? "",
    yearPriceId: process.env.STRIPE_PRICE_PREMIUM_YEAR ?? "",
    price: 99.99,
    yearPrice: 999.9,
    dealLimit: Infinity,
    canViewAnalytics: true,
    canViewTrafficSources: true,
    canViewTrends: true,
    canShowSocialLinks: true,
    canListRealEstate: true,
    priorityRanking: true,
    featuredOnHomepage: true,
    features: [
      "Everything in Growth",
      "Unlimited deals",
      "Featured placement (homepage + digest)",
      "Priority in search results",
      "1 Featured Deal of the Week rotation / mo",
      "Sponsor Spotlight ad included",
      "List homes for sale & rent on /homes",
      "Priority support",
    ],
  },
} as const

export type TierKey = keyof typeof TIERS
export type TierConfig = (typeof TIERS)[TierKey]

const TIER_KEYS = Object.keys(TIERS) as TierKey[]

export function isBillingInterval(v: unknown): v is BillingInterval {
  return v === "month" || v === "year"
}

/**
 * The interval we can actually bill: "year" only when that tier's yearly
 * Stripe price is configured, otherwise monthly. Callers record THIS in
 * metadata so it never claims an annual charge that didn't happen.
 */
/** Annual is offered only once both yearly Stripe prices are configured (env). Server-side only. */
export function annualAvailable(): boolean {
  return !!(TIERS.standard.yearPriceId && TIERS.premium.yearPriceId)
}

export function resolveInterval(tier: TierKey, interval: BillingInterval): BillingInterval {
  return interval === "year" && TIERS[tier].yearPriceId ? "year" : "month"
}

/** Stripe price id for a tier + interval; falls back to monthly when yearly is unset. */
export function priceIdFor(tier: TierKey, interval: BillingInterval): string {
  const t = TIERS[tier]
  return interval === "year" && t.yearPriceId ? t.yearPriceId : t.priceId
}

/** Display amount (USD) for a tier + interval. */
export function displayPrice(tier: TierKey, interval: BillingInterval): number {
  return interval === "year" ? TIERS[tier].yearPrice : TIERS[tier].price
}

/** Map any configured Stripe price id (monthly or yearly) back to its tier. */
export function tierFromAnyPriceId(priceId: string): TierKey | null {
  if (!priceId) return null
  for (const key of TIER_KEYS) {
    const t = TIERS[key]
    if (t.priceId === priceId || t.yearPriceId === priceId) return key
  }
  return null
}

/** Which cadence a configured Stripe price id bills on; null if unknown. */
export function intervalFromPriceId(priceId: string): BillingInterval | null {
  if (!priceId) return null
  for (const key of TIER_KEYS) {
    const t = TIERS[key]
    if (t.priceId === priceId) return "month"
    if (t.yearPriceId === priceId) return "year"
  }
  return null
}

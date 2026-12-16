import { NextResponse } from "next/server"
import type Stripe from "stripe"
import { auth } from "@/auth"
import { db } from "@/db/client"
import { subscriptions } from "@/db/schema"
import {
  stripe,
  validStripeCustomerId,
  TIERS,
  isBillingInterval,
  priceIdFor,
  resolveInterval,
  type BillingInterval,
  type TierKey,
} from "@/lib/stripe"
import { eq } from "drizzle-orm"

type SubStatus = "active" | "past_due" | "canceled" | "trialing"

/** payment_behavior "error_if_incomplete" surfaces a declined card as a 402 card error. */
function isCardError(err: unknown): boolean {
  const e = err as { type?: string; statusCode?: number } | null
  return e?.type === "StripeCardError" || e?.statusCode === 402
}

export async function POST(request: Request) {
  let session
  try {
    session = await auth()
  } catch (err) {
    console.error("[stripe/checkout] auth() failed:", err)
    return NextResponse.json({ error: "Authentication error. Please sign in again." }, { status: 401 })
  }

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (session.user.role !== "business") {
    return NextResponse.json({ error: "Only business accounts can subscribe" }, { status: 403 })
  }

  let body: { tier: TierKey; interval?: BillingInterval }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 })
  }
  const { tier } = body

  if (!TIERS[tier]) {
    return NextResponse.json({ error: "Invalid tier" }, { status: 400 })
  }
  if (body.interval !== undefined && !isBillingInterval(body.interval)) {
    return NextResponse.json({ error: "Invalid interval" }, { status: 400 })
  }

  // Growth and Plus are both self-serve: the same Checkout flow, different price.

  const userId = Number(session.user.id)

  // Free tier is a downgrade — no Stripe checkout. If there's a live Stripe
  // subscription we must actually cancel it (at period end so they keep the
  // access they already paid for); otherwise the customer keeps getting billed.
  if (tier === "free") {
    let existing
    try {
      existing = await db.query.subscriptions.findFirst({
        where: eq(subscriptions.userId, userId),
      })
    } catch (err) {
      console.error("[stripe/checkout] DB query failed (free tier):", err)
      return NextResponse.json({ error: "Database error. Please try again." }, { status: 503 })
    }

    const baseUrl = process.env.AUTH_URL ?? "http://localhost:3000"

    if (existing?.stripeSubscriptionId) {
      // Schedule cancellation at period end. Do NOT touch tier/subscriptionId
      // here — the customer.subscription.updated/deleted webhook records the
      // final downgrade once Stripe actually cancels.
      try {
        await stripe.subscriptions.update(existing.stripeSubscriptionId, {
          cancel_at_period_end: true,
        })
      } catch (err) {
        console.error("[stripe/checkout] failed to schedule subscription cancellation:", err)
        return NextResponse.json(
          { error: "We couldn't cancel your subscription. Please try again in a minute." },
          { status: 502 }
        )
      }
      return NextResponse.json({ url: `${baseUrl}/dashboard/billing?success=1` })
    }

    // No live Stripe subscription — just make sure a free record exists.
    try {
      if (existing) {
        await db.update(subscriptions)
          .set({ tier: "free", status: "active", stripeSubscriptionId: null, cancelAtPeriodEnd: 0, updatedAt: new Date() })
          .where(eq(subscriptions.userId, userId))
      } else {
        await db.insert(subscriptions).values({
          userId,
          tier: "free",
          status: "active",
          cancelAtPeriodEnd: 0,
        })
      }
    } catch (err) {
      console.error("[stripe/checkout] DB update failed (free tier):", err)
      return NextResponse.json({ error: "Database error. Please try again." }, { status: 503 })
    }

    return NextResponse.json({ url: `${baseUrl}/dashboard/billing?success=1` })
  }

  // Annual only when that tier's yearly price exists; otherwise bill monthly
  // and say so in metadata.
  const interval = resolveInterval(tier, body.interval ?? "month")
  const priceId = priceIdFor(tier, interval)
  if (!priceId) {
    return NextResponse.json({ error: "Stripe price not configured for this tier. Contact support." }, { status: 503 })
  }

  const userEmail = session.user.email!

  // Get or create Stripe customer
  let stripeCustomerId: string
  let existing
  try {
    existing = await db.query.subscriptions.findFirst({
      where: eq(subscriptions.userId, userId),
    })
  } catch (err) {
    console.error("[stripe/checkout] DB query failed:", err)
    return NextResponse.json({ error: "Database error. Please try again." }, { status: 503 })
  }

  // A member who already pays switches plan or cadence IN PLACE. A second
  // Checkout would open a second subscription and leave the old one charging.
  if (
    existing?.stripeSubscriptionId &&
    (existing.status === "active" || existing.status === "past_due")
  ) {
    let current: Stripe.Subscription
    try {
      current = await stripe.subscriptions.retrieve(existing.stripeSubscriptionId)
    } catch (err) {
      console.error("[stripe/checkout] subscription retrieve failed:", err)
      return NextResponse.json(
        { error: "We couldn't reach our payment provider. Please try again in a minute." },
        { status: 502 }
      )
    }

    const item = current.items.data[0]
    // Stale row (Stripe already canceled it) or nothing to swap → fresh Checkout below.
    if (current.status !== "canceled" && item) {
      if (item.price.id === priceId) {
        return NextResponse.json({ switched: false, same: true })
      }

      let updated: Stripe.Subscription
      try {
        updated = await stripe.subscriptions.update(current.id, {
          items: [{ id: item.id, price: priceId }],
          proration_behavior: "always_invoice",
          billing_cycle_anchor: "now",
          payment_behavior: "error_if_incomplete",
          cancel_at_period_end: false,
          metadata: { userId: String(userId), tier, interval },
        })
      } catch (err) {
        if (isCardError(err)) {
          // Nothing changed in Stripe or our DB — they fix the card, then retry.
          return NextResponse.json({ error: "payment_failed" }, { status: 402 })
        }
        console.error("[stripe/checkout] subscription switch failed:", err)
        return NextResponse.json(
          { error: "We couldn't change your plan. Please try again in a minute." },
          { status: 502 }
        )
      }

      const periodEndTs = updated.items.data[0]?.current_period_end
      try {
        await db.update(subscriptions)
          .set({
            tier,
            status: updated.status as SubStatus,
            currentPeriodEnd: periodEndTs ? new Date(periodEndTs * 1000) : null,
            cancelAtPeriodEnd: 0,
            updatedAt: new Date(),
          })
          .where(eq(subscriptions.userId, userId))
      } catch (err) {
        // Non-fatal — customer.subscription.updated reconciles the row.
        console.error("[stripe/checkout] DB update failed after switch:", err)
      }
      return NextResponse.json({ switched: true })
    }
  }

  // Self-healing: only reuse the stored customer if it actually exists in the
  // current Stripe account (ids from before the account migration are stale).
  const validExistingId = await validStripeCustomerId(existing?.stripeCustomerId)
  if (validExistingId) {
    stripeCustomerId = validExistingId
  } else {
    let customer
    try {
      customer = await stripe.customers.create({
        email: userEmail,
        metadata: { userId: String(userId) },
      })
    } catch (err) {
      console.error("[stripe/checkout] customer create failed:", err)
      return NextResponse.json(
        { error: "We couldn't reach our payment provider. Please try again in a minute." },
        { status: 502 }
      )
    }
    stripeCustomerId = customer.id

    // Persist the customer ID immediately so retries reuse the same customer
    try {
      if (existing) {
        await db.update(subscriptions)
          .set({ stripeCustomerId: customer.id, status: "trialing", updatedAt: new Date() })
          .where(eq(subscriptions.userId, userId))
      } else {
        await db.insert(subscriptions).values({
          userId,
          stripeCustomerId: customer.id,
          tier: "free",
          status: "trialing",
          cancelAtPeriodEnd: 0,
        })
      }
    } catch (err) {
      console.error("[stripe/checkout] failed to save stripeCustomerId:", err)
      // Non-fatal — the webhook will update on checkout.session.completed
    }
  }

  const baseUrl = process.env.AUTH_URL ?? "http://localhost:3000"

  let checkoutSession
  try {
    checkoutSession = await stripe.checkout.sessions.create({
      customer: stripeCustomerId,
      mode: "subscription",
      payment_method_types: ["card"],
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${baseUrl}/dashboard/billing?success=1`,
      cancel_url: `${baseUrl}/dashboard/billing?canceled=1`,
      allow_promotion_codes: true,
      // "always": trials owe $0 today, and with "if_required" Stripe skipped the
      // card entirely — trial members had no payment method and quietly expired
      // at day 14 instead of converting. Comp'd members (100%-off promo) now
      // enter a card too; they're still never charged.
      payment_method_collection: "always",
      metadata: { userId: String(userId), tier, interval },
      // No trial for new members — the card is charged today. Subscriptions
      // already mid-trial in Stripe are untouched and run out their free days.
      subscription_data: {
        metadata: { userId: String(userId), tier, interval },
      },
    })
  } catch (err) {
    console.error("[stripe/checkout] session create failed:", err)
    return NextResponse.json(
      { error: "We couldn't start checkout. Please try again in a minute." },
      { status: 502 }
    )
  }

  if (!checkoutSession.url) {
    console.error("[stripe/checkout] checkout session created but url is null", checkoutSession.id)
    return NextResponse.json({ error: "Stripe returned no checkout URL. Please try again." }, { status: 502 })
  }

  return NextResponse.json({ url: checkoutSession.url })
}

"use server"

import { z } from "zod"
import bcrypt from "bcryptjs"
import { eq, or, sql } from "drizzle-orm"
import { redirect } from "next/navigation"
import { AuthError } from "next-auth"
import { getTranslations } from "next-intl/server"
import { db } from "@/db/client"
import { ensureDigestSubscription } from "@/lib/digest-subscribe"
import { users, businesses, subscriptions } from "@/db/schema"
import { signIn } from "@/auth"
import { stripe, validStripeCustomerId, TIERS, priceIdFor, resolveInterval } from "@/lib/stripe"
import type { TierKey } from "@/lib/stripe"
import { getEffectiveTierForUser } from "@/lib/entitlement"
import { uploadImage } from "@/lib/blob"
import { geocodeAddress } from "@/lib/geocode"
import { sendWelcomeEmail, notifyPlatform } from "@/lib/email"
import { localizedResolveLompocAddress, getCurrentLocale } from "@/lib/i18n-helpers"
import { isUnclaimedBusiness } from "@/lib/business-ownership"
import { track, stitchSession } from "@/lib/analytics/track"
import { getSessionId } from "@/lib/analytics/session"

// ─── Step 1 — Account creation ──────────────────────────────────────────────

const step1Schema = z.object({
  ownerFullName: z.string().min(2, "Owner name must be at least 2 characters"),
  businessName: z.string().min(2, "Business name must be at least 2 characters"),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  categoryId: z.coerce.number().int().positive().optional(),
  // Optional: mobile vendors, home-based and PO-box businesses have no public address.
  address: z.string().min(5, "Enter a valid address").optional().or(z.literal("")),
  phone: z.string().optional(),
})

export type BizSignupState =
  | { error?: string; checkoutUrl?: string }
  | undefined

/** Validates Step 1 data — called client-side via action to get inline errors. */
export async function validateStep1Action(
  _prev: BizSignupState,
  formData: FormData
): Promise<BizSignupState> {
  const t = await getTranslations("errors.signupBusiness")

  const parsed = step1Schema.safeParse({
    ownerFullName: formData.get("ownerFullName"),
    businessName: formData.get("businessName"),
    email: formData.get("email"),
    password: formData.get("password"),
    categoryId: formData.get("categoryId") || undefined,
    // "I don't have a public address" disables the field, so it is absent (null) — treat as "".
    address: formData.get("address") ?? "",
    phone: formData.get("phone") || undefined,
  })
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? t("invalidInput") }
  }

  // Only enforce the Lompoc check when an address was supplied. A business with
  // no public address is verified by the admin approval step instead — every
  // signup already lands as status "pending".
  if (parsed.data.address) {
    const { error: addrErr } = await localizedResolveLompocAddress(parsed.data.address)
    if (addrErr) return { error: addrErr }
  }

  const existing = await db.query.users.findFirst({
    where: eq(users.email, parsed.data.email),
  })
  if (existing) {
    return { error: t("emailAlreadyExistsShort") }
  }

  // Valid — no error returned (caller advances to step 2)
}

// ─── Final submit — creates account, subscription, redirects to Stripe or step 4 ─

const finalSchema = z.object({
  ownerFullName: z.string().min(2),
  businessName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  categoryId: z.coerce.number().int().positive().optional(),
  address: z.string().min(5).optional().or(z.literal("")),
  phone: z.string().optional(),
  plan: z.enum(["free", "standard", "premium"]),
  // Annual = pay 10 months, get 12. Missing/garbage → monthly.
  interval: z.enum(["month", "year"]).catch("month"),
})

export async function businessSignupSubmitAction(
  _prev: BizSignupState,
  formData: FormData
): Promise<BizSignupState> {
  const t = await getTranslations("errors.signupBusiness")

  // Guard: if account fields are missing the session was lost — tell the user to restart
  if (!formData.get("email")) {
    return { error: t("sessionExpired") }
  }

  const parsed = finalSchema.safeParse({
    ownerFullName: formData.get("ownerFullName") ?? "",
    businessName: formData.get("businessName") ?? "",
    email: formData.get("email") ?? "",
    password: formData.get("password") ?? "",
    categoryId: formData.get("categoryId") || undefined,
    address: formData.get("address") ?? "",
    phone: formData.get("phone") || undefined,
    plan: formData.get("plan") ?? "",
    interval: formData.get("interval") ?? "month",
  })

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? t("invalidInput") }
  }

  const { ownerFullName, businessName, email, password, categoryId, phone, plan } =
    parsed.data
  // Only "year" when that tier's yearly price is configured — metadata must
  // describe what Stripe actually bills.
  const interval = plan === "free" ? "month" : resolveInterval(plan as TierKey, parsed.data.interval)
  let address = parsed.data.address

  if (address) {
    const resolved = await localizedResolveLompocAddress(address)
    if (resolved.error) return { error: resolved.error }
    address = resolved.normalized // ZIP filled in server-side when missing
  }

  const existing = await db.query.users.findFirst({ where: eq(users.email, email) })
  if (existing) {
    // Check if this is a resume-after-Stripe-cancel scenario:
    // the user's account was created but payment never completed.
    const passwordMatch = existing.passwordHash
      ? await bcrypt.compare(password, existing.passwordHash)
      : false
    if (passwordMatch && existing.role === "business") {
      const existingSub = await db.query.subscriptions.findFirst({
        where: (s, { eq: e }) => e(s.userId, existing.id),
      })
      if (existingSub?.status === "trialing" && plan !== "free") {
        // Resume: create a new Stripe checkout for the existing customer
        const baseUrl = process.env.AUTH_URL ?? "http://localhost:3000"
        const tierKey = plan as TierKey
        const priceId = priceIdFor(tierKey, interval)
        if (priceId) {
          try {
            // Reuse the stored customer only if it exists in the current
            // Stripe account — stale pre-migration ids self-heal here.
            const storedCustomerId = await validStripeCustomerId(existingSub.stripeCustomerId)
            const customerId =
              storedCustomerId ??
              (
                await stripe.customers.create({
                  email,
                  metadata: { userId: String(existing.id) },
                })
              ).id

            if (customerId !== existingSub.stripeCustomerId) {
              await db
                .update(subscriptions)
                .set({ stripeCustomerId: customerId })
                .where(eq(subscriptions.userId, existing.id))
            }

            const checkoutSession = await stripe.checkout.sessions.create({
              customer: customerId,
              mode: "subscription",
              payment_method_types: ["card"],
              line_items: [{ price: priceId, quantity: 1 }],
              success_url: `${baseUrl}/signup/business/profile?userId=${existing.id}&session_id={CHECKOUT_SESSION_ID}`,
              cancel_url: `${baseUrl}/signup/business?step=3&canceled=1`,
              metadata: { userId: String(existing.id), tier: plan, interval },
              subscription_data: { metadata: { userId: String(existing.id), tier: plan, interval } },
            })

            if (!checkoutSession.url) {
              return { error: t("couldNotCreateCheckout") }
            }

            // Sign in the existing user before redirecting
            try {
              await signIn("credentials", { email, password, redirect: false })
            } catch (err) {
              if (err instanceof AuthError) {
                return { error: t("signInFailed") }
              }
              throw err
            }

            return { checkoutUrl: checkoutSession.url }
          } catch (err) {
            if (err instanceof Error && err.message.includes("NEXT_REDIRECT")) throw err
            return { error: t("paymentSetupFailed") }
          }
        }
      }
    }
    return {
      error: t("emailAlreadyExists"),
    }
  }

  const passwordHash = await bcrypt.hash(password, 10)
  const locale = await getCurrentLocale()
  const [newUser] = await db
    .insert(users)
    .values({ email, passwordHash, role: "business", locale })
    .returning({ id: users.id })

  const userId = newUser.id

  // Partners get the Monday digest from day one (idempotent, unsub-safe).
  await ensureDigestSubscription(email, locale as "en" | "es")

  // Stitch anonymous session to new user, then track signup
  const sid = getSessionId()
  if (sid) await stitchSession(sid, userId)
  await track("business_signup", {
    userId,
    sessionId: sid,
    targetType: "user",
    targetId: userId,
    props: { via: "email" },
  })

  // Slugify business name
  const slug = businessName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

  // Geocode address
  let coords: { lat: number; lng: number } | null = null
  try {
    if (address) coords = await geocodeAddress(address)
  } catch {
    // non-fatal — continue without coords
  }

  // Adopt an existing UNCLAIMED listing instead of creating a blank duplicate.
  // Most businesses were already scraped/enriched under a placeholder owner
  // (photos, about, traffic) — if we match one by normalized phone or slug, we
  // hand the member THAT page to edit rather than a fresh empty one. This is
  // the fix for the duplicate-listing problem (e.g. the Vargas Jewelers case).
  const normalizedPhone = (phone ?? "").replace(/[^0-9]/g, "")
  const candidates = await db
    .select({ id: businesses.id, slug: businesses.slug, ownerEmail: users.email, status: businesses.status })
    .from(businesses)
    .leftJoin(users, eq(businesses.ownerUserId, users.id))
    .where(
      or(
        eq(businesses.slug, slug),
        normalizedPhone.length >= 7
          ? sql`regexp_replace(coalesce(${businesses.phone}, ''), '[^0-9]', '', 'g') = ${normalizedPhone}`
          : sql`false`
      )
    )
  const adopt = candidates.find(
    (c) => c.status !== "rejected" && isUnclaimedBusiness(c.ownerEmail)
  )

  if (adopt) {
    // Take over the existing listing — preserve its enrichment (photos, about,
    // hours, address). The member edits it from here.
    await db
      .update(businesses)
      .set({ ownerUserId: userId, ownerFullName })
      .where(eq(businesses.id, adopt.id))
  } else {
    await db.insert(businesses).values({
      ownerUserId: userId,
      ownerFullName,
      name: businessName,
      slug,
      // Empty string would masquerade as "has an address"; store NULL so every
      // downstream check (map filter, profile render) treats it as absent.
      address: address || null,
      lat: coords?.lat ?? null,
      lng: coords?.lng ?? null,
      phone: phone ?? null,
      categoryId: categoryId ?? null,
      status: "pending",
    })
  }

  // Fire-and-forget welcome email — don't block signup on failure
  // Website badge links to the live /biz page only when they adopted an
  // already-approved listing; a brand-new listing is pending → dashboard.
  sendWelcomeEmail(email, ownerFullName, "business", locale, {
    bizSlug: adopt?.status === "approved" ? adopt.slug : null,
  }).catch((err) =>
    console.error("[businessSignupSubmitAction] welcome email failed:", err)
  )

  // Alert the founder inbox — this wizard is the path real signups take, and
  // it was silent while only the legacy signup action notified. Fire-and-forget.
  const esc = (s: string) => s.replace(/</g, "&lt;")
  notifyPlatform("🏪 New business signup", [
    `<strong>${esc(businessName)}</strong>${adopt ? " (adopted existing listing)" : " (new listing, pending approval)"}`,
    `Owner: ${esc(ownerFullName)} (${email})`,
    `Address: ${address ? esc(address) : "—"} · Phone: ${phone ?? "—"}`,
  ]).catch((err) =>
    console.error("[businessSignupSubmitAction] platform notify failed:", err)
  )

  // Auto sign-in
  try {
    await signIn("credentials", { email, password, redirect: false })
  } catch (err) {
    if (err instanceof AuthError) {
      return { error: t("accountCreatedSignInFailed") }
    }
    throw err
  }

  const baseUrl = process.env.AUTH_URL ?? "http://localhost:3000"
  const tierKey = plan as TierKey

  if (plan === "free") {
    // Free plan — create subscription record and go straight to profile setup
    await db.insert(subscriptions).values({
      userId,
      tier: "free",
      status: "active",
      cancelAtPeriodEnd: 0,
    })
    redirect(`/signup/business/profile?userId=${userId}`)
  }

  // Paid plan — Stripe checkout
  const priceId = priceIdFor(tierKey, interval)
  if (!priceId) {
    // Stripe not configured — create free sub, skip to profile with a notice
    await db.insert(subscriptions).values({
      userId,
      tier: "free",
      status: "active",
      cancelAtPeriodEnd: 0,
    })
    redirect(`/signup/business/profile?userId=${userId}&stripe_pending=1`)
  }

  try {
    const customer = await stripe.customers.create({
      email,
      metadata: { userId: String(userId) },
    })
    await db.insert(subscriptions).values({
      userId,
      stripeCustomerId: customer.id,
      tier: "free",
      status: "trialing",
      cancelAtPeriodEnd: 0,
    })

    const checkoutSession = await stripe.checkout.sessions.create({
      customer: customer.id,
      mode: "subscription",
      payment_method_types: ["card"],
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${baseUrl}/signup/business/profile?userId=${userId}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/signup/business?step=3&canceled=1`,
      metadata: { userId: String(userId), tier: plan, interval },
      subscription_data: { metadata: { userId: String(userId), tier: plan, interval } },
    })

    if (!checkoutSession.url) {
      return { error: t("couldNotCreateCheckout") }
    }
    return { checkoutUrl: checkoutSession.url }
  } catch (err) {
    if (err instanceof Error && err.message.includes("NEXT_REDIRECT")) throw err
    return { error: t("paymentSetupFailed") }
  }
}

// ─── Step 4 — Profile setup ─────────────────────────────────────────────────

const profileSchema = z.object({
  logoUrl: z.string().optional(),
  coverUrl: z.string().optional(),
  description: z.string().optional(),
  website: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  instagramUrl: z.string().url().optional().or(z.literal("")),
  facebookUrl: z.string().url().optional().or(z.literal("")),
  tiktokUrl: z.string().url().optional().or(z.literal("")),
})

export type ProfileSetupState = { error?: string } | undefined

export async function profileSetupAction(
  _prev: ProfileSetupState,
  formData: FormData
): Promise<ProfileSetupState> {
  const t = await getTranslations("errors.signupBusiness")
  const logoFile = formData.get("logo") as File | null
  const coverFile = formData.get("cover") as File | null

  let logoUrl: string | undefined
  let coverUrl: string | undefined
  try {
    if (logoFile && logoFile.size > 0) logoUrl = await uploadImage(logoFile, "logos")
    if (coverFile && coverFile.size > 0) coverUrl = await uploadImage(coverFile, "covers")
  } catch (e) {
    return { error: e instanceof Error ? e.message : t("uploadFailed") }
  }

  const parsed = profileSchema.safeParse({
    description: formData.get("description") || undefined,
    website: formData.get("website") || undefined,
    instagramUrl: formData.get("instagramUrl") || undefined,
    facebookUrl: formData.get("facebookUrl") || undefined,
    tiktokUrl: formData.get("tiktokUrl") || undefined,
  })
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? t("invalidInput") }
  }
  const data = parsed.data

  // Find the business for the current user (just created)
  const { auth } = await import("@/auth")
  const session = await auth()
  if (!session?.user) return { error: t("notAuthenticated") }
  const userId = parseInt(session.user.id, 10)

  const biz = await db.query.businesses.findFirst({
    where: (b, { eq: e }) => e(b.ownerUserId, userId),
  })
  if (!biz) return { error: t("businessNotFound") }

  await db.update(businesses).set({
    description: data.description ?? null,
    website: data.website || null,
    instagramUrl: data.instagramUrl || null,
    facebookUrl: data.facebookUrl || null,
    tiktokUrl: data.tiktokUrl || null,
    ...(logoUrl ? { logoUrl } : {}),
    ...(coverUrl ? { coverUrl } : {}),
  }).where(eq(businesses.id, biz.id))

  // Only route into "post your first deal" when this account can actually post
  // one — Free (dealLimit 0) used to be guided into a form it could never submit.
  redirect((await canPostDeals(userId)) ? "/signup/business/first-deal" : "/dashboard")
}

/** True when the user's effective tier allows posting at least one deal. */
export async function canPostDeals(userId: number): Promise<boolean> {
  // Use the effective tier so trialing and comped (plan_override) users — not
  // just status "active" — are correctly routed to post their first deal.
  const tier = await getEffectiveTierForUser(userId)
  return TIERS[tier].dealLimit > 0
}

// ─── Stripe return — verify payment server-side so paid features unlock even
// when the webhook is delayed or missing ────────────────────────────────────

export async function confirmCheckoutOnReturn(
  sessionId: string
): Promise<"paid" | "unpaid" | "error"> {
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId)
    if (session.mode !== "subscription" || session.payment_status !== "paid") return "unpaid"

    const userId = Number(session.metadata?.userId)
    const tier = (session.metadata?.tier ?? "free") as TierKey
    if (!userId || tier === "free") return "unpaid"

    // The webhook may have landed first — keep this idempotent.
    const existing = await db.query.subscriptions.findFirst({
      where: eq(subscriptions.userId, userId),
    })
    if (existing?.tier === tier && existing.status === "active") return "paid"

    const stripeSubscriptionId =
      typeof session.subscription === "string" ? session.subscription : session.subscription?.id
    // TODO: the real Stripe subscription status (e.g. "trialing") is not readily
    // available here — session.subscription is an unexpanded id string, so we
    // cannot distinguish an active vs trialing sub without an extra retrieve/expand.
    // The webhook is the source of truth and will reconcile the true status; this
    // return-path write only needs to unlock paid features promptly, so we set
    // "active". Do not fabricate a trialing status here.
    await db
      .update(subscriptions)
      .set({
        tier,
        status: "active",
        ...(stripeSubscriptionId ? { stripeSubscriptionId } : {}),
        updatedAt: new Date(),
      })
      .where(eq(subscriptions.userId, userId))
    return "paid"
  } catch {
    return "error"
  }
}

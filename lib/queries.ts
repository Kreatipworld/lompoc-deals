import { and, desc, eq, gt, gte, inArray, ne, notInArray, or, sql } from "drizzle-orm"
import { REDIRECTED_BLOG_SLUGS } from "@/lib/blog-redirects"
import { eventCoverUrl, venueBusinessSlug } from "./event-cover"
import { collapseRecurring, type Cadence } from "./event-recurrence"
import { db } from "@/db/client"
import { deals, businesses, categories, favorites, propertyListings, events, dealEvents, activities, blogPosts, subscriptions, listingLeads } from "@/db/schema"
import { looseLike } from "@/lib/search-match"
import { effectiveTier } from "@/lib/tier"
import { weightedSlots } from "@/lib/featured-rotation"
import { localizeFields, pick, type Locale } from "@/lib/localize"

/**
 * Share of homepage showcase slots that lean to paying partners. Paid listings must
 * be clearly worth paying for, but not to the point that free businesses vanish from
 * the homepage entirely — the feed should still look like the whole town.
 */
const PARTNER_SLOT_CHANCE = 0.7

export type DealCardData = {
  id: number
  type: "coupon" | "special" | "announcement"
  title: string
  description: string | null
  imageUrl: string | null
  discountText: string | null
  terms: string | null
  expiresAt: Date
  featured: boolean
  business: {
    id: number
    name: string
    slug: string
    logoUrl: string | null
    coverUrl: string | null
    categoryName: string | null
    categorySlug: string | null
    address: string | null
    phone: string | null
  }
}

const baseDealSelect = {
  id: deals.id,
  type: deals.type,
  title: deals.title,
  description: deals.description,
  imageUrl: deals.imageUrl,
  discountText: deals.discountText,
  terms: deals.terms,
  // Spanish twins (NULL until the translation cron fills them; rowToCard falls back to English)
  titleEs: deals.titleEs,
  descriptionEs: deals.descriptionEs,
  termsEs: deals.termsEs,
  discountTextEs: deals.discountTextEs,
  expiresAt: deals.expiresAt,
  bizId: businesses.id,
  bizName: businesses.name,
  bizSlug: businesses.slug,
  bizLogoUrl: businesses.logoUrl,
  bizCoverUrl: businesses.coverUrl,
  bizAddress: businesses.address,
  bizPhone: businesses.phone,
  catName: categories.name,
  catSlug: categories.slug,
  bizOwnerUserId: businesses.ownerUserId,
  bizPlanOverride: businesses.planOverride,
  bizGracePeriodEndsAt: businesses.gracePeriodEndsAt,
  subTier: subscriptions.tier,
  subStatus: subscriptions.status,
}

type DealRow = {
  id: number
  type: "coupon" | "special" | "announcement"
  title: string
  description: string | null
  imageUrl: string | null
  discountText: string | null
  terms: string | null
  titleEs?: string | null
  descriptionEs?: string | null
  termsEs?: string | null
  discountTextEs?: string | null
  expiresAt: Date
  bizId: number
  bizName: string
  bizSlug: string
  bizLogoUrl: string | null
  bizCoverUrl: string | null
  bizAddress: string | null
  bizPhone: string | null
  catName: string | null
  catSlug: string | null
  bizOwnerUserId: number
  bizPlanOverride: "free" | "standard" | "premium" | null
  bizGracePeriodEndsAt: Date | null
  subTier: "free" | "standard" | "premium" | null
  subStatus: "active" | "past_due" | "canceled" | "trialing" | null
}

function rowToCard(r: DealRow, locale: Locale = "en"): DealCardData {
  const tier = effectiveTier({
    planOverride: r.bizPlanOverride ?? null,
    subTier: r.subTier ?? null,
    subStatus: r.subStatus ?? null,
    gracePeriodEndsAt: r.bizGracePeriodEndsAt ?? null,
  })
  return {
    id: r.id,
    type: r.type,
    title: pick(locale, r.title, r.titleEs),
    description: pick(locale, r.description, r.descriptionEs),
    imageUrl: r.imageUrl,
    discountText: pick(locale, r.discountText, r.discountTextEs),
    terms: pick(locale, r.terms, r.termsEs),
    expiresAt: r.expiresAt,
    featured: tier === "premium",
    business: {
      id: r.bizId,
      name: r.bizName,
      slug: r.bizSlug,
      logoUrl: r.bizLogoUrl,
      coverUrl: r.bizCoverUrl,
      categoryName: r.catName,
      categorySlug: r.catSlug,
      address: r.bizAddress,
      phone: r.bizPhone,
    },
  }
}

/**
 * Business rows select the `descriptionEs` / `aboutEs` twins alongside the English;
 * on /es the twin replaces the English field when it exists, otherwise English stays.
 * The returned shape is unchanged, so pages keep reading `description` / `about`.
 */
function localizeBusinessRows<R extends Record<string, unknown>>(locale: Locale, rows: R[]): R[] {
  if (locale !== "es") return rows
  return rows.map((r) => localizeFields(locale, r, ["description", "about"]))
}

const activeAndApproved = and(
  gt(deals.expiresAt, sql`now()`),
  eq(deals.paused, false),
  eq(businesses.status, "approved")
)

// Rank deals by effective plan so paying businesses surface first:
// Plus (premium) = 2, Growth (standard) = 1, Free = 0. Admin planOverride wins,
// otherwise an active/trialing subscription counts. Approximates effectiveTier()
// for ordering (grace-period nuance is ignored — fine for ranking).
const tierRank = sql`case
  when ${businesses.planOverride} = 'premium' then 2
  when ${businesses.planOverride} = 'standard' then 1
  when ${businesses.planOverride} = 'free' then 0
  when ${subscriptions.status} in ('active','trialing') and ${subscriptions.tier} = 'premium' then 2
  when ${subscriptions.status} in ('active','trialing') and ${subscriptions.tier} = 'standard' then 1
  when ${subscriptions.status} = 'past_due' and ${businesses.gracePeriodEndsAt} > now() and ${subscriptions.tier} = 'premium' then 2
  when ${subscriptions.status} = 'past_due' and ${businesses.gracePeriodEndsAt} > now() and ${subscriptions.tier} = 'standard' then 1
  else 0 end`

export async function getActiveDeals(limit = 50, locale: Locale = "en"): Promise<DealCardData[]> {
  const rows = await db
    .select(baseDealSelect)
    .from(deals)
    .innerJoin(businesses, eq(deals.businessId, businesses.id))
    .leftJoin(categories, eq(businesses.categoryId, categories.id))
    .leftJoin(subscriptions, eq(subscriptions.userId, businesses.ownerUserId))
    .where(activeAndApproved)
    .orderBy(desc(tierRank), desc(deals.createdAt))
    .limit(limit)
  return rows.map((r) => rowToCard(r, locale))
}

export async function getDealsByCategorySlug(
  slug: string,
  limit = 50,
  locale: Locale = "en"
): Promise<DealCardData[]> {
  const rows = await db
    .select(baseDealSelect)
    .from(deals)
    .innerJoin(businesses, eq(deals.businessId, businesses.id))
    .leftJoin(categories, eq(businesses.categoryId, categories.id))
    .leftJoin(subscriptions, eq(subscriptions.userId, businesses.ownerUserId))
    .where(and(activeAndApproved, eq(categories.slug, slug)))
    .orderBy(desc(tierRank), desc(deals.createdAt))
    .limit(limit)
  return rows.map((r) => rowToCard(r, locale))
}

export async function searchDeals(
  q: string,
  limit = 50,
  locale: Locale = "en"
): Promise<DealCardData[]> {
  const rows = await db
    .select(baseDealSelect)
    .from(deals)
    .innerJoin(businesses, eq(deals.businessId, businesses.id))
    .leftJoin(categories, eq(businesses.categoryId, categories.id))
    .leftJoin(subscriptions, eq(subscriptions.userId, businesses.ownerUserId))
    .where(
      and(
        activeAndApproved,
        or(
          // looseLike, not ilike: "js glass" must find "J's Glass Co". See lib/search.ts.
          looseLike(deals.title, q),
          looseLike(deals.description, q),
          looseLike(businesses.name, q),
          // A deal from a pizzeria should surface for "pizza" even when neither the deal nor the
          // business name says so — the same fault Eye on I reported in business search.
          looseLike(businesses.description, q)
        )
      )
    )
    .orderBy(desc(tierRank), desc(deals.createdAt))
    .limit(limit)
  return rows.map((r) => rowToCard(r, locale))
}

export async function getDealById(id: number, locale: Locale = "en"): Promise<DealCardData | null> {
  const rows = await db
    .select(baseDealSelect)
    .from(deals)
    .innerJoin(businesses, eq(deals.businessId, businesses.id))
    .leftJoin(categories, eq(businesses.categoryId, categories.id))
    .leftJoin(subscriptions, eq(subscriptions.userId, businesses.ownerUserId))
    .where(
      and(
        eq(deals.id, id),
        eq(businesses.status, "approved"),
        eq(deals.paused, false)
      )
    )
    .limit(1)
  return rows[0] ? rowToCard(rows[0], locale) : null
}

export type DirectoryBusiness = {
  id: number
  name: string
  slug: string
  description: string | null
  address: string | null
  phone: string | null
  website: string | null
  logoUrl: string | null
  photoUrl: string | null
  categoryId: number | null
  categoryName: string | null
  categorySlug: string | null
  activeDealCount: number
  hoursJson: unknown
  /** Effective plan rank: Plus 2, Growth 1, Free 0. Members are showcased first everywhere. */
  tier: number
  /** Coordinates when the business has a street address; category maps pin these. */
  lat?: number | null
  lng?: number | null
}

export async function getDirectoryBusinesses(locale: Locale = "en"): Promise<DirectoryBusiness[]> {
  const rows = await db
    .select({
      id: businesses.id,
      name: businesses.name,
      slug: businesses.slug,
      description: businesses.description,
      descriptionEs: businesses.descriptionEs,
      address: businesses.address,
      phone: businesses.phone,
      website: businesses.website,
      logoUrl: businesses.logoUrl,
      photoUrl: sql<string | null>`coalesce(${businesses.coverUrl}, ${businesses.photosJson}->>0)`,
      categoryId: businesses.categoryId,
      categoryName: categories.name,
      categorySlug: categories.slug,
      activeDealCount: sql<number>`count(distinct ${deals.id}) filter (where ${deals.expiresAt} > now())::int`,
      hoursJson: businesses.hoursJson,
      tier: sql<number>`coalesce(max(${tierRank}), 0)::int`,
    })
    .from(businesses)
    .leftJoin(categories, eq(businesses.categoryId, categories.id))
    .leftJoin(deals, eq(deals.businessId, businesses.id))
    .leftJoin(subscriptions, eq(subscriptions.userId, businesses.ownerUserId))
    .where(eq(businesses.status, "approved"))
    .groupBy(businesses.id, categories.id)
    // Growth/Plus members first (user, Sep 4: "always showcasing first than others"),
    // then the busiest, then A–Z.
    .orderBy(sql`coalesce(max(${tierRank}), 0) desc`, sql`count(distinct ${deals.id}) filter (where ${deals.expiresAt} > now()) desc`, businesses.name)
  return localizeBusinessRows(locale, rows)
}

export async function getBusinessesByCategorySlug(categorySlug: string, locale: Locale = "en"): Promise<DirectoryBusiness[]> {
  const rows = await db
    .select({
      id: businesses.id,
      name: businesses.name,
      slug: businesses.slug,
      description: businesses.description,
      descriptionEs: businesses.descriptionEs,
      address: businesses.address,
      phone: businesses.phone,
      website: businesses.website,
      logoUrl: businesses.logoUrl,
      photoUrl: sql<string | null>`coalesce(${businesses.coverUrl}, ${businesses.photosJson}->>0)`,
      categoryId: businesses.categoryId,
      categoryName: categories.name,
      categorySlug: categories.slug,
      activeDealCount: sql<number>`count(distinct ${deals.id}) filter (where ${deals.expiresAt} > now())::int`,
      hoursJson: businesses.hoursJson,
      tier: sql<number>`coalesce(max(${tierRank}), 0)::int`,
      lat: businesses.lat,
      lng: businesses.lng,
    })
    .from(businesses)
    .leftJoin(categories, eq(businesses.categoryId, categories.id))
    .leftJoin(deals, eq(deals.businessId, businesses.id))
    .leftJoin(subscriptions, eq(subscriptions.userId, businesses.ownerUserId))
    .where(and(eq(businesses.status, "approved"), eq(categories.slug, categorySlug)))
    .groupBy(businesses.id, categories.id)
    // Category-Exclusive owner first, then Plus, then Growth members, then
    // everyone else — alphabetical within.
    .orderBy(
      desc(businesses.sponsorExclusive),
      sql`coalesce(max(${tierRank}), 0) desc`,
      businesses.name
    )
  return localizeBusinessRows(locale, rows)
}

/**
 * Food & drink spots for the homepage "hungry" rail. Photo required — this rail
 * is appetite-driven. Businesses with live deals lead; random() rotates the rest
 * so the rail changes every visit as the directory grows.
 */
export async function getFoodSpots(limit = 10, locale: Locale = "en"): Promise<DirectoryBusiness[]> {
  const rows = await db
    .select({
      id: businesses.id,
      name: businesses.name,
      slug: businesses.slug,
      description: businesses.description,
      descriptionEs: businesses.descriptionEs,
      address: businesses.address,
      phone: businesses.phone,
      website: businesses.website,
      logoUrl: businesses.logoUrl,
      photoUrl: sql<string | null>`coalesce(${businesses.coverUrl}, ${businesses.photosJson}->>0)`,
      categoryId: businesses.categoryId,
      categoryName: categories.name,
      categorySlug: categories.slug,
      activeDealCount: sql<number>`count(distinct ${deals.id}) filter (where ${deals.expiresAt} > now())::int`,
      hoursJson: businesses.hoursJson,
      tierRank: sql<number>`0`,
      tier: sql<number>`0`,
    })
    .from(businesses)
    .leftJoin(categories, eq(businesses.categoryId, categories.id))
    .leftJoin(deals, eq(deals.businessId, businesses.id))
    .where(
      and(
        eq(businesses.status, "approved"),
        eq(categories.slug, "food-drink"),
        sql`coalesce(${businesses.coverUrl}, ${businesses.photosJson}->>0) is not null`
      )
    )
    .groupBy(businesses.id, categories.id)
    .orderBy(
      sql`count(distinct ${deals.id}) filter (where ${deals.expiresAt} > now()) desc`,
      sql`random()`
    )
    .limit(limit)
  return localizeBusinessRows(locale, rows)
}

export async function getFeaturedBusinesses(limit = 6, locale: Locale = "en"): Promise<DirectoryBusiness[]> {
  const rows = await db
    .select({
      id: businesses.id,
      name: businesses.name,
      slug: businesses.slug,
      description: businesses.description,
      descriptionEs: businesses.descriptionEs,
      address: businesses.address,
      phone: businesses.phone,
      website: businesses.website,
      logoUrl: businesses.logoUrl,
      photoUrl: sql<string | null>`coalesce(${businesses.coverUrl}, ${businesses.photosJson}->>0)`,
      categoryId: businesses.categoryId,
      categoryName: categories.name,
      categorySlug: categories.slug,
      // distinct: the subscriptions join below can multiply rows per business
      activeDealCount: sql<number>`count(distinct ${deals.id}) filter (where ${deals.expiresAt} > now())::int`,
      hoursJson: businesses.hoursJson,
      tierRank: sql<number>`max(${tierRank})::int`,
      tier: sql<number>`coalesce(max(${tierRank}), 0)::int`,
    })
    .from(businesses)
    .leftJoin(categories, eq(businesses.categoryId, categories.id))
    .leftJoin(deals, eq(deals.businessId, businesses.id))
    .leftJoin(subscriptions, eq(subscriptions.userId, businesses.ownerUserId))
    .where(eq(businesses.status, "approved"))
    .groupBy(businesses.id, categories.id)
    // Paying tiers sort first only so every partner is guaranteed to be IN the
    // sampled pool; the visible order is decided by weightedSlots below. The
    // random() tiebreak means the free businesses in the pool differ each request,
    // so it is never the same handful competing for the open slots.
    .orderBy(sql`max(${tierRank}) desc`, sql`random()`)
    .limit(Math.max(limit * 10, 60))

  // Balance paid against unpaid: partners are preferred (they are paying for
  // visibility) but free listings still surface, so the homepage reflects the
  // whole town rather than only the subscriber list.
  const partners = rows.filter((r) => r.tierRank > 0)
  const unpaid = rows.filter((r) => r.tierRank === 0)
  return localizeBusinessRows(locale, weightedSlots(partners, unpaid, limit, PARTNER_SLOT_CHANCE))
}

/**
 * Every paying member (Growth or Plus, subscription or comp), newest member
 * first — the homepage "Featured members" front row. No sampling, no limit:
 * joining IS the listing here, automatically, the moment the card is in.
 */
export async function getPartnerBusinesses(locale: Locale = "en"): Promise<DirectoryBusiness[]> {
  const rows = await db
    .select({
      id: businesses.id,
      name: businesses.name,
      slug: businesses.slug,
      description: businesses.description,
      descriptionEs: businesses.descriptionEs,
      address: businesses.address,
      phone: businesses.phone,
      website: businesses.website,
      logoUrl: businesses.logoUrl,
      photoUrl: sql<string | null>`coalesce(${businesses.coverUrl}, ${businesses.photosJson}->>0)`,
      categoryId: businesses.categoryId,
      categoryName: categories.name,
      categorySlug: categories.slug,
      activeDealCount: sql<number>`count(distinct ${deals.id}) filter (where ${deals.expiresAt} > now())::int`,
      hoursJson: businesses.hoursJson,
      tierRank: sql<number>`max(${tierRank})::int`,
      tier: sql<number>`coalesce(max(${tierRank}), 0)::int`,
    })
    .from(businesses)
    .leftJoin(categories, eq(businesses.categoryId, categories.id))
    .leftJoin(deals, eq(deals.businessId, businesses.id))
    .leftJoin(subscriptions, eq(subscriptions.userId, businesses.ownerUserId))
    .where(eq(businesses.status, "approved"))
    .groupBy(businesses.id, categories.id)
    .having(sql`max(${tierRank}) > 0`)
    .orderBy(sql`coalesce(max(${subscriptions.createdAt}), ${businesses.createdAt}) desc`)
  return localizeBusinessRows(locale, rows)
}

export type PropertyListing = {
  id: number
  type: "for-sale" | "for-rent"
  title: string
  description: string | null
  priceCents: number
  beds: number | null
  baths: number | null
  sqft: number | null
  address: string | null
  imageUrl: string | null
  status: string
  lat: number | null
  lng: number | null
  openHouseAt: Date | null
  homeType: string | null
  business: { id: number; name: string; slug: string; logoUrl: string | null }
}

// A home shows on the market while it is active and not past its expiry
// (agents renew from the dashboard). Archived = retired scrape rows.
const liveListing = () =>
  and(
    eq(propertyListings.status, "active"),
    or(sql`${propertyListings.expiresAt} is null`, gt(propertyListings.expiresAt, sql`now()`))
  )

const listingColumns = {
  id: propertyListings.id,
  type: propertyListings.type,
  title: propertyListings.title,
  description: propertyListings.description,
  priceCents: propertyListings.priceCents,
  beds: propertyListings.beds,
  baths: propertyListings.baths,
  sqft: propertyListings.sqft,
  address: propertyListings.address,
  imageUrl: propertyListings.imageUrl,
  status: propertyListings.status,
  lat: propertyListings.lat,
  lng: propertyListings.lng,
  openHouseAt: propertyListings.openHouseAt,
  homeType: propertyListings.homeType,
  bizId: businesses.id,
  bizName: businesses.name,
  bizSlug: businesses.slug,
  bizLogo: businesses.logoUrl,
}

function toListing(r: {
  id: number; type: "for-sale" | "for-rent"; title: string; description: string | null; priceCents: number
  beds: number | null; baths: number | null; sqft: number | null; address: string | null; imageUrl: string | null
  status: string; lat: number | null; lng: number | null; openHouseAt: Date | null; homeType: string | null
  bizId: number; bizName: string; bizSlug: string; bizLogo: string | null
}): PropertyListing {
  return {
    id: r.id,
    type: r.type,
    title: r.title,
    description: r.description,
    priceCents: r.priceCents,
    beds: r.beds,
    baths: r.baths,
    sqft: r.sqft,
    address: r.address,
    imageUrl: r.imageUrl,
    status: r.status,
    lat: r.lat,
    lng: r.lng,
    openHouseAt: r.openHouseAt,
    homeType: r.homeType,
    business: { id: r.bizId, name: r.bizName, slug: r.bizSlug, logoUrl: r.bizLogo },
  }
}

/** Leads per listing for one business (dashboard list rows). */
export async function getLeadCountsByListing(businessId: number): Promise<Record<number, number>> {
  const rows = await db
    .select({ listingId: listingLeads.listingId, n: sql<number>`count(*)::int` })
    .from(listingLeads)
    .where(eq(listingLeads.businessId, businessId))
    .groupBy(listingLeads.listingId)
  const out: Record<number, number> = {}
  for (const r of rows) if (r.listingId != null) out[r.listingId] = r.n
  return out
}

export async function getListingsByBusinessId(
  businessId: number
): Promise<PropertyListing[]> {
  const rows = await db
    .select(listingColumns)
    .from(propertyListings)
    .innerJoin(businesses, eq(propertyListings.businessId, businesses.id))
    .where(and(eq(propertyListings.businessId, businessId), liveListing()))
    .orderBy(desc(propertyListings.createdAt))
  return rows.map(toListing)
}

/** Every live home on the market (any approved business, newest first). */
export async function getAllRealEstateListings(
  type?: "for-sale" | "for-rent",
  limit?: number
): Promise<PropertyListing[]> {
  const conditions = [liveListing(), eq(businesses.status, "approved")]
  if (type) conditions.push(eq(propertyListings.type, type))

  const q = db
    .select(listingColumns)
    .from(propertyListings)
    .innerJoin(businesses, eq(propertyListings.businessId, businesses.id))
    .where(and(...conditions))
    .orderBy(desc(propertyListings.createdAt))
  const rows = limit ? await q.limit(limit) : await q
  return rows.map(toListing)
}

export async function getListingById(id: number) {
  const rows = await db
    .select({
      listing: propertyListings,
      bizId: businesses.id,
      bizName: businesses.name,
      bizSlug: businesses.slug,
      bizPhone: businesses.phone,
      bizWebsite: businesses.website,
      bizEmail: businesses.email,
      bizLogo: businesses.logoUrl,
      bizCover: businesses.coverUrl,
      bizInstagram: businesses.instagramUrl,
    })
    .from(propertyListings)
    .innerJoin(businesses, eq(propertyListings.businessId, businesses.id))
    .where(and(eq(propertyListings.id, id), ne(propertyListings.status, "archived")))
    .limit(1)
  if (!rows.length) return null
  const r = rows[0]
  return {
    ...r.listing,
    business: {
      id: r.bizId,
      name: r.bizName,
      slug: r.bizSlug,
      phone: r.bizPhone,
      website: r.bizWebsite,
      email: r.bizEmail,
      logoUrl: r.bizLogo,
      coverUrl: r.bizCover,
      instagramUrl: r.bizInstagram,
    },
  }
}

// ---------- featured agents (real estate) ----------
// Included with Plus while we test: an approved real-estate business whose
// effective tier is Plus is a "featured agent". Newest Plus member first.
export type FeaturedAgent = {
  id: number
  name: string
  slug: string
  phone: string | null
  logoUrl: string | null
  coverUrl: string | null
  homes: number
}

export async function getFeaturedAgents(limit = 3): Promise<FeaturedAgent[]> {
  const rows = await db
    .select({
      id: businesses.id,
      name: businesses.name,
      slug: businesses.slug,
      phone: businesses.phone,
      logoUrl: businesses.logoUrl,
      coverUrl: businesses.coverUrl,
      createdAt: businesses.createdAt,
      rank: sql<number>`max(${tierRank})::int`,
      homes: sql<number>`count(distinct ${propertyListings.id}) filter (where ${propertyListings.status} = 'active' and (${propertyListings.expiresAt} is null or ${propertyListings.expiresAt} > now()))::int`,
    })
    .from(businesses)
    .innerJoin(categories, eq(businesses.categoryId, categories.id))
    .leftJoin(subscriptions, eq(subscriptions.userId, businesses.ownerUserId))
    .leftJoin(propertyListings, eq(propertyListings.businessId, businesses.id))
    .where(and(eq(businesses.status, "approved"), eq(categories.slug, "real-estate")))
    .groupBy(businesses.id)
    .having(sql`max(${tierRank}) >= 2`)
    .orderBy(desc(businesses.createdAt))
    .limit(limit)
  return rows.map((r) => ({ id: r.id, name: r.name, slug: r.slug, phone: r.phone, logoUrl: r.logoUrl, coverUrl: r.coverUrl, homes: r.homes }))
}

export async function isFeaturedAgent(businessId: number): Promise<boolean> {
  const rows = await db
    .select({ rank: sql<number>`max(${tierRank})::int` })
    .from(businesses)
    .innerJoin(categories, eq(businesses.categoryId, categories.id))
    .leftJoin(subscriptions, eq(subscriptions.userId, businesses.ownerUserId))
    .where(and(eq(businesses.id, businessId), eq(businesses.status, "approved"), eq(categories.slug, "real-estate")))
    .groupBy(businesses.id)
  return (rows[0]?.rank ?? 0) >= 2
}

// ---------- listing leads (owner dashboard) ----------
export type LeadRow = {
  id: number
  kind: string
  name: string
  email: string
  phone: string | null
  message: string | null
  listingTitle: string | null
  createdAt: Date
}

export async function getListingLeadStats(businessId: number): Promise<{ last30: number; allTime: number; recent: LeadRow[] }> {
  const [counts, recent] = await Promise.all([
    db
      .select({
        last30: sql<number>`count(*) filter (where ${listingLeads.createdAt} > now() - interval '30 days')::int`,
        allTime: sql<number>`count(*)::int`,
      })
      .from(listingLeads)
      .where(eq(listingLeads.businessId, businessId)),
    db
      .select({
        id: listingLeads.id,
        kind: listingLeads.kind,
        name: listingLeads.name,
        email: listingLeads.email,
        phone: listingLeads.phone,
        message: listingLeads.message,
        listingTitle: propertyListings.title,
        createdAt: listingLeads.createdAt,
      })
      .from(listingLeads)
      .leftJoin(propertyListings, eq(listingLeads.listingId, propertyListings.id))
      .where(eq(listingLeads.businessId, businessId))
      .orderBy(desc(listingLeads.createdAt))
      .limit(10),
  ])
  return { last30: counts[0]?.last30 ?? 0, allTime: counts[0]?.allTime ?? 0, recent }
}

export type MapBusiness = {
  id: number
  name: string
  slug: string
  lat: number
  lng: number
  activeDealCount: number
  categoryName: string | null
  categorySlug: string | null
  hoursJson: unknown
  address: string | null
}

export async function getMapBusinesses(): Promise<MapBusiness[]> {
  const rows = await db
    .select({
      id: businesses.id,
      name: businesses.name,
      slug: businesses.slug,
      lat: businesses.lat,
      lng: businesses.lng,
      address: businesses.address,
      hoursJson: businesses.hoursJson,
      categoryName: categories.name,
      categorySlug: categories.slug,
      activeDealCount: sql<number>`count(${deals.id}) filter (where ${deals.expiresAt} > now())::int`,
    })
    .from(businesses)
    .leftJoin(deals, eq(deals.businessId, businesses.id))
    .leftJoin(categories, eq(businesses.categoryId, categories.id))
    .where(
      and(
        eq(businesses.status, "approved"),
        sql`${businesses.lat} is not null and ${businesses.lng} is not null`
      )
    )
    .groupBy(businesses.id, categories.id)

  return rows
    .filter((r) => r.lat !== null && r.lng !== null)
    .map((r) => ({
      id: r.id,
      name: r.name,
      slug: r.slug,
      lat: r.lat as number,
      lng: r.lng as number,
      address: r.address,
      hoursJson: r.hoursJson,
      categoryName: r.categoryName,
      categorySlug: r.categorySlug,
      activeDealCount: r.activeDealCount,
    }))
}

export async function getAllCategories() {
  // Only return categories that have at least one approved business
  const rows = await db
    .selectDistinct({
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
      icon: categories.icon,
    })
    .from(categories)
    .innerJoin(businesses, and(eq(businesses.categoryId, categories.id), eq(businesses.status, "approved")))
    .orderBy(categories.name)
  return rows
}

/**
 * One representative real-business cover photo per category, for the homepage
 * category cards. Prefers premium members, then website-enriched businesses,
 * then the best-photographed — so each category shows an authentic local photo.
 * Returns { categorySlug: coverUrl }.
 */
export async function getCategoryCoverImages(): Promise<Record<string, string>> {
  const res = await db.execute(sql`
    SELECT DISTINCT ON (c.slug) c.slug AS slug, b.cover_url AS cover_url
    FROM businesses b
    JOIN categories c ON c.id = b.category_id
    WHERE b.status = 'approved' AND b.cover_url LIKE 'http%'
    ORDER BY c.slug,
      COALESCE(b.plan_override = 'premium', false) DESC,
      (b.about_source = 'website') DESC,
      -- photos_json is occasionally a legacy scalar string; jsonb_array_length
      -- on a scalar is a query-killing error (it 500'd the homepage on Aug 14),
      -- so guard on the type instead of trusting the shape.
      CASE WHEN jsonb_typeof(b.photos_json) = 'array' THEN jsonb_array_length(b.photos_json) ELSE 0 END DESC,
      b.id
  `)
  const rows = (res as unknown as { rows?: Array<{ slug: string; cover_url: string }> }).rows
    ?? (res as unknown as Array<{ slug: string; cover_url: string }>)
  const map: Record<string, string> = {}
  for (const r of rows) map[r.slug] = r.cover_url
  return map
}

/** Cover URLs for a hand-picked set of businesses (approved, real http covers only), keyed by id. */
export async function getBusinessCoverUrls(ids: number[]): Promise<Record<number, string>> {
  if (!ids.length) return {}
  const res = await db.execute(sql`
    SELECT b.id AS id, b.cover_url AS cover_url FROM businesses b
    WHERE b.id IN ${sql.raw(`(${ids.map((n) => Math.trunc(n)).join(",")})`)}
      AND b.status = 'approved' AND b.cover_url LIKE 'http%'
  `)
  const rows = (res as unknown as { rows?: Array<{ id: number; cover_url: string }> }).rows
    ?? (res as unknown as Array<{ id: number; cover_url: string }>)
  const map: Record<number, string> = {}
  for (const r of rows) map[Number(r.id)] = r.cover_url
  return map
}

export type CategoryWithDeals = {
  id: number
  name: string
  slug: string
  icon: string | null
  deals: DealCardData[]
}

export async function getDealsGroupedByCategory(
  perCategory = 6,
  locale: Locale = "en"
): Promise<CategoryWithDeals[]> {
  const cats = await getAllCategories()
  const results = await Promise.all(
    cats.map(async (cat) => {
      const catDeals = await getDealsByCategorySlug(cat.slug, perCategory, locale)
      return { ...cat, deals: catDeals }
    })
  )
  // Only return categories that have at least one active deal
  return results.filter((c) => c.deals.length > 0)
}

export type WineryBusiness = {
  id: number
  name: string
  slug: string
  description: string | null
  address: string | null
  phone: string | null
  website: string | null
  logoUrl: string | null
}

export async function getWineryBusinesses(locale: Locale = "en"): Promise<WineryBusiness[]> {
  const rows = await db
    .select({
      id: businesses.id,
      name: businesses.name,
      slug: businesses.slug,
      description: businesses.description,
      descriptionEs: businesses.descriptionEs,
      address: businesses.address,
      phone: businesses.phone,
      website: businesses.website,
      logoUrl: businesses.logoUrl,
    })
    .from(businesses)
    .innerJoin(categories, eq(businesses.categoryId, categories.id))
    .where(and(eq(businesses.status, "approved"), eq(categories.slug, "wineries")))
    .orderBy(businesses.name)
  return localizeBusinessRows(locale, rows)
}

export async function getSiteStats() {
  const [bizRow, dealRow, catRow] = await Promise.all([
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(businesses)
      .where(eq(businesses.status, "approved")),
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(deals)
      .innerJoin(businesses, eq(deals.businessId, businesses.id))
      .where(activeAndApproved),
    db
      .select({ n: sql<number>`count(distinct ${categories.id})::int` })
      .from(categories)
      .innerJoin(businesses, and(eq(businesses.categoryId, categories.id), eq(businesses.status, "approved"))),
  ])
  return {
    businesses: bizRow[0]?.n ?? 0,
    activeDeals: dealRow[0]?.n ?? 0,
    categories: catRow[0]?.n ?? 0,
  }
}

export async function getFavoritedDeals(
  userId: number,
  locale: Locale = "en"
): Promise<DealCardData[]> {
  const rows = await db
    .select(baseDealSelect)
    .from(favorites)
    .innerJoin(deals, eq(favorites.dealId, deals.id))
    .innerJoin(businesses, eq(deals.businessId, businesses.id))
    .leftJoin(categories, eq(businesses.categoryId, categories.id))
    .leftJoin(subscriptions, eq(subscriptions.userId, businesses.ownerUserId))
    .where(and(eq(favorites.userId, userId), activeAndApproved))
    .orderBy(desc(deals.createdAt))
  return rows.map((r) => rowToCard(r, locale))
}

export async function getBusinessBySlug(slug: string, locale: Locale = "en") {
  const biz = await db.query.businesses.findFirst({
    where: (b, { and: a, eq: e }) =>
      a(e(b.slug, slug), e(b.status, "approved")),
  })
  if (!biz) return null

  let category: { name: string; slug: string } | null = null
  if (biz.categoryId) {
    const c = await db.query.categories.findFirst({
      where: (c, { eq: e }) => e(c.id, biz.categoryId!),
    })
    if (c) category = { name: c.name, slug: c.slug }
  }

  // Fetch owner email so we can detect the system placeholder for the claim CTA
  let ownerEmail: string | null = null
  const ownerRow = await db.query.users.findFirst({
    where: (u, { eq: e }) => e(u.id, biz.ownerUserId),
    columns: { email: true },
  })
  if (ownerRow) ownerEmail = ownerRow.email

  // Resolve the real paid tier (override OR live subscription) — every paying
  // member is an Official Partner, so the page needs more than planOverride.
  const subRow = await db.query.subscriptions.findFirst({
    where: (s, { eq: e }) => e(s.userId, biz.ownerUserId),
    columns: { tier: true, status: true },
  })
  const paidTier = effectiveTier({
    planOverride: biz.planOverride,
    subTier: subRow?.tier ?? null,
    subStatus: subRow?.status ?? null,
    gracePeriodEndsAt: biz.gracePeriodEndsAt,
  })

  const bizDeals = await db
    .select(baseDealSelect)
    .from(deals)
    .innerJoin(businesses, eq(deals.businessId, businesses.id))
    .leftJoin(categories, eq(businesses.categoryId, categories.id))
    .leftJoin(subscriptions, eq(subscriptions.userId, businesses.ownerUserId))
    .where(and(eq(businesses.id, biz.id), gt(deals.expiresAt, sql`now()`)))
    .orderBy(desc(deals.createdAt))

  // The row carries the raw English plus the *_es twins; on /es the twin leads for
  // description/about (the dashboard reads its own query, so the owner still edits English).
  const localized = localizeFields(locale, biz, ["description", "about", "seoDescriptor"])
  return {
    business: { ...localized, category, ownerEmail, effectiveTier: paidTier },
    deals: bizDeals.map((r) => rowToCard(r, locale)),
  }
}

// ─── User dashboard ──────────────────────────────────────────────────────────

export type UserCouponData = {
  dealId: number
  dealTitle: string
  dealType: "coupon" | "special" | "announcement"
  discountText: string | null
  imageUrl: string | null
  expiresAt: Date
  claimedAt: Date
  businessName: string
  businessSlug: string
  isExpired: boolean
}

export type UserRedemptionData = {
  dealId: number
  dealTitle: string
  discountText: string | null
  redeemedAt: Date
  businessName: string
  businessSlug: string
}

export async function getUserClaimedCoupons(userId: number, locale: Locale = "en"): Promise<UserCouponData[]> {
  const rows = await db
    .select({
      dealId: deals.id,
      dealTitle: deals.title,
      dealTitleEs: deals.titleEs,
      dealType: deals.type,
      discountText: deals.discountText,
      discountTextEs: deals.discountTextEs,
      imageUrl: deals.imageUrl,
      expiresAt: deals.expiresAt,
      claimedAt: dealEvents.createdAt,
      businessName: businesses.name,
      businessSlug: businesses.slug,
    })
    .from(dealEvents)
    .innerJoin(deals, eq(dealEvents.dealId, deals.id))
    .innerJoin(businesses, eq(deals.businessId, businesses.id))
    .where(and(eq(dealEvents.userId, userId), eq(dealEvents.eventType, "claim")))
    .orderBy(desc(dealEvents.createdAt))

  const now = new Date()
  return rows.map(({ dealTitleEs, discountTextEs, ...r }) => ({
    ...r,
    dealTitle: pick(locale, r.dealTitle, dealTitleEs),
    discountText: pick(locale, r.discountText, discountTextEs),
    isExpired: r.expiresAt < now,
  }))
}

export async function getUserRedemptions(userId: number, locale: Locale = "en"): Promise<UserRedemptionData[]> {
  const rows = await db
    .select({
      dealId: deals.id,
      dealTitle: deals.title,
      dealTitleEs: deals.titleEs,
      discountText: deals.discountText,
      discountTextEs: deals.discountTextEs,
      redeemedAt: dealEvents.createdAt,
      businessName: businesses.name,
      businessSlug: businesses.slug,
    })
    .from(dealEvents)
    .innerJoin(deals, eq(dealEvents.dealId, deals.id))
    .innerJoin(businesses, eq(deals.businessId, businesses.id))
    .where(and(eq(dealEvents.userId, userId), eq(dealEvents.eventType, "redeem")))
    .orderBy(desc(dealEvents.createdAt))

  return rows.map(({ dealTitleEs, discountTextEs, ...r }) => ({
    ...r,
    dealTitle: pick(locale, r.dealTitle, dealTitleEs),
    discountText: pick(locale, r.discountText, discountTextEs),
  }))
}

export async function getDealEngagement(
  businessId: number
): Promise<Array<{ dealId: number; claims: number; redeems: number }>> {
  const rows = await db
    .select({
      dealId: dealEvents.dealId,
      claims: sql<number>`count(*) filter (where ${dealEvents.eventType} = 'claim')`,
      redeems: sql<number>`count(*) filter (where ${dealEvents.eventType} = 'redeem')`,
    })
    .from(dealEvents)
    .innerJoin(deals, eq(dealEvents.dealId, deals.id))
    .where(eq(deals.businessId, businessId))
    .groupBy(dealEvents.dealId)
  return rows.map((r) => ({ dealId: r.dealId, claims: Number(r.claims), redeems: Number(r.redeems) }))
}

// ─── Events ──────────────────────────────────────────────────────────────────

export type EventCardData = {
  id: number
  title: string
  description: string | null
  location: string | null
  imageUrl: string | null
  category: string
  startsAt: Date
  endsAt: Date | null
  /** Where the row came from ("launch-library" rows get a parsed Spanish title as fallback). */
  source: string
  business: { id: number; name: string; slug: string } | null
  /** How often this event repeats, when the feed listed several occurrences. */
  cadence: Cadence
  /** Upcoming occurrences of this event, including this one. */
  occurrences: number
}

/**
 * Localized text column: on /es prefer the `_es` twin when it has been written, else the
 * English source. Blank twins count as missing so a half-written translation never shows.
 */
function esOr<T>(locale: string | undefined, en: T, es: unknown) {
  return locale === "es"
    ? sql<string | null>`coalesce(nullif(trim(${es}), ''), ${en})`
    : en
}

/** Upcoming events hosted by one business (its page's "Upcoming events" block). */
export async function getBusinessEvents(businessId: number, locale?: string, limit = 6) {
  return db
    .select({
      id: events.id,
      title: esOr(locale, events.title, events.titleEs),
      location: events.location,
      imageUrl: events.imageUrl,
      category: events.category,
      startsAt: events.startsAt,
      endsAt: events.endsAt,
    })
    .from(events)
    .where(and(eq(events.status, "approved"), eq(events.businessId, businessId), gte(events.startsAt, sql`now()`)))
    .orderBy(events.startsAt)
    .limit(limit)
}

export async function getUpcomingEvents(
  category?: string,
  limit = 8,
  locale?: string
): Promise<EventCardData[]> {
  const now = sql`now()`

  const rows = await db
    .select({
      id: events.id,
      title: esOr(locale, events.title, events.titleEs),
      description: esOr(locale, events.description, events.descriptionEs),
      location: events.location,
      imageUrl: events.imageUrl,
      category: events.category,
      startsAt: events.startsAt,
      endsAt: events.endsAt,
      source: events.source,
      bizId: businesses.id,
      bizName: businesses.name,
      bizSlug: businesses.slug,
    })
    .from(events)
    .leftJoin(businesses, eq(events.businessId, businesses.id))
    .where(
      and(
        eq(events.status, "approved"),
        gte(events.startsAt, now),
        category
          ? eq(events.category, category as typeof events.category._.data)
          : undefined
      )
    )
    .orderBy(events.startsAt)
    // Recurring events occupy many rows (the ghost tour alone has 14), so read a wider
    // window and collapse below — otherwise one weekly event can fill the whole grid.
    .limit(Math.min(limit * 8, 200))

  // Every feed event arrives with the same generic photo, so resolve a real cover here:
  // the venue's own photo for the handful of venues we carry, otherwise a topic card.
  const venueSlugs = Array.from(new Set(rows.map((r) => venueBusinessSlug(r.location)).filter(Boolean) as string[]))
  const venuePhotos = new Map<string, string[]>()
  if (venueSlugs.length > 0) {
    const vb = await db
      .select({
        slug: businesses.slug,
        cover: businesses.coverUrl,
        photos: businesses.photosJson,
      })
      .from(businesses)
      .where(and(eq(businesses.status, "approved"), inArray(businesses.slug, venueSlugs)))
    for (const v of vb) {
      const list = [
        ...(Array.isArray(v.photos) ? (v.photos as string[]) : []),
        ...(v.cover ? [v.cover] : []),
      ].filter((u, i, a) => u && a.indexOf(u) === i)
      if (list.length > 0) venuePhotos.set(v.slug, list)
    }
  }

  return collapseRecurring(rows)
    .slice(0, limit)
    .map((r) => {
    const vslug = venueBusinessSlug(r.location)
    return {
      id: r.id,
      title: r.title ?? "",
      description: r.description,
      location: r.location,
      imageUrl: eventCoverUrl(
        { id: r.id, imageUrl: r.imageUrl, title: r.title, location: r.location },
        vslug ? venuePhotos.get(vslug) ?? null : null
      ),
      category: r.category,
      startsAt: r.startsAt,
      endsAt: r.endsAt,
      source: r.source,
      business:
        r.bizId && r.bizName && r.bizSlug
          ? { id: r.bizId, name: r.bizName, slug: r.bizSlug }
          : null,
      cadence: r.cadence,
      occurrences: r.occurrences,
    }
  })
}

// ─── Activities ───────────────────────────────────────────────────────────────

export type ActivityData = {
  id: number
  title: string
  /** English title regardless of locale — the key for dedup/exclusion joins (businesses.name). */
  titleEn: string
  slug: string
  category: string
  description: string | null
  address: string | null
  lat: number | null
  lng: number | null
  imageUrl: string | null
  photosJson: unknown // string[] when populated
  tips: string | null
  seasonality: string | null
  sourceUrl: string | null
  featured: boolean
}


/**
 * Activity columns for a locale. Spanish rows fall back to the English column when a
 * translation hasn't been written yet, so a partially translated table still renders.
 */
function activityFields(locale?: string) {
  const es = locale === "es"
  return {
    id: activities.id,
    title: es
      ? sql<string>`coalesce(nullif(trim(${activities.titleEs}), ''), ${activities.title})`
      : activities.title,
    titleEn: activities.title,
    slug: activities.slug,
    category: activities.category,
    description: es
      ? sql<string | null>`coalesce(${activities.descriptionEs}, ${activities.description})`
      : activities.description,
    address: activities.address,
    lat: activities.lat,
    lng: activities.lng,
    imageUrl: activities.imageUrl,
    photosJson: activities.photosJson,
    tips: es
      ? sql<string | null>`coalesce(${activities.tipsEs}, ${activities.tips})`
      : activities.tips,
    seasonality: es
      ? sql<string | null>`coalesce(${activities.seasonalityEs}, ${activities.seasonality})`
      : activities.seasonality,
    sourceUrl: activities.sourceUrl,
    featured: activities.featured,
  }
}

export async function getActivities(
  category?: string,
  limit = 50,
  locale?: string
): Promise<ActivityData[]> {
  const rows = await db
    .select(activityFields(locale))
    .from(activities)
    .where(category ? eq(activities.category, category) : undefined)
    .orderBy(desc(activities.featured), activities.title)
    .limit(limit)
  return rows
}

export async function getFeaturedActivities(limit = 6, locale?: string): Promise<ActivityData[]> {
  const rows = await db
    .select(activityFields(locale))
    .from(activities)
    .where(eq(activities.featured, true))
    .orderBy(activities.title)
    .limit(limit)
  return rows
}

export async function getActivityBySlug(
  slug: string,
  locale?: string
): Promise<ActivityData | null> {
  const rows = await db
    .select(activityFields(locale))
    .from(activities)
    .where(eq(activities.slug, slug))
    .limit(1)
  return rows[0] ?? null
}

export async function getActivityCategories(): Promise<string[]> {
  const rows = await db
    .selectDistinct({ category: activities.category })
    .from(activities)
    .orderBy(activities.category)
  return rows.map((r) => r.category)
}

export type MapActivity = {
  id: number
  title: string
  slug: string
  lat: number
  lng: number
  category: string
}

export async function getMapActivities(): Promise<MapActivity[]> {
  const rows = await db
    .select({
      id: activities.id,
      title: activities.title,
      slug: activities.slug,
      lat: activities.lat,
      lng: activities.lng,
      category: activities.category,
    })
    .from(activities)
    .where(sql`${activities.lat} is not null and ${activities.lng} is not null`)
  return rows
    .filter((r) => r.lat !== null && r.lng !== null)
    .map((r) => ({
      id: r.id,
      title: r.title,
      slug: r.slug,
      lat: r.lat as number,
      lng: r.lng as number,
      category: r.category,
    }))
}

// ---------- blog ----------

export type BlogPostCard = {
  id: number
  slug: string
  title: string
  /** English title regardless of locale — topic/cover derivation keys off English keywords. */
  titleEn: string
  excerpt: string | null
  imageUrl: string | null
  category: string | null
  tags: string[] | null
  authorName: string | null
  publishedAt: Date | null
}

export type BlogPostFull = BlogPostCard & {
  content: string
  metaDescription: string | null
  updatedAt: Date
  /** Language of `content` as returned — "es" only when the Spanish body was actually used. */
  contentLang: "en" | "es"
}

export async function getPublishedBlogPosts(
  limit = 20,
  offset = 0,
  category?: string,
  topicTag?: string,
  locale?: string
): Promise<BlogPostCard[]> {
  // Posts folded into another page (lib/blog-redirects.ts) 308 away — never list them.
  const conditions = [eq(blogPosts.status, "published"), notInArray(blogPosts.slug, REDIRECTED_BLOG_SLUGS)]
  if (category) conditions.push(eq(blogPosts.category, category))
  if (topicTag) conditions.push(sql`${blogPosts.tags} @> ${JSON.stringify([topicTag])}::jsonb`)

  const rows = await db
    .select({
      id: blogPosts.id,
      slug: blogPosts.slug,
      title: esOr(locale, blogPosts.title, blogPosts.titleEs),
      titleEn: blogPosts.title,
      excerpt: esOr(locale, blogPosts.excerpt, blogPosts.excerptEs),
      imageUrl: blogPosts.imageUrl,
      category: blogPosts.category,
      tags: blogPosts.tags,
      authorName: blogPosts.authorName,
      publishedAt: blogPosts.publishedAt,
    })
    .from(blogPosts)
    .where(and(...conditions))
    .orderBy(desc(blogPosts.publishedAt))
    .limit(limit)
    .offset(offset)

  return rows as BlogPostCard[]
}

export async function getBlogPostBySlug(slug: string, locale?: string): Promise<BlogPostFull | null> {
  const rows = await db
    .select()
    .from(blogPosts)
    .where(and(eq(blogPosts.slug, slug), eq(blogPosts.status, "published")))
    .limit(1)

  if (!rows[0]) return null
  const r = rows[0]
  // Spanish twins are NULL until the translation cron writes them; English is always the fallback.
  const es = locale === "es"
  const has = (v: string | null | undefined): v is string => !!v && v.trim().length > 0
  const useEsContent = es && has(r.contentEs)
  return {
    id: r.id,
    slug: r.slug,
    title: es && has(r.titleEs) ? r.titleEs : r.title,
    titleEn: r.title,
    excerpt: es && has(r.excerptEs) ? r.excerptEs : r.excerpt,
    content: useEsContent ? (r.contentEs as string) : r.content,
    contentLang: useEsContent ? "es" : "en",
    imageUrl: r.imageUrl,
    category: r.category,
    tags: r.tags as string[] | null,
    authorName: r.authorName,
    publishedAt: r.publishedAt,
    metaDescription: es && has(r.metaDescriptionEs) ? r.metaDescriptionEs : r.metaDescription,
    updatedAt: r.updatedAt,
  }
}

export async function getBlogCategories(): Promise<string[]> {
  const rows = await db
    .selectDistinct({ category: blogPosts.category })
    .from(blogPosts)
    .where(and(eq(blogPosts.status, "published"), sql`${blogPosts.category} is not null`))
    .orderBy(blogPosts.category)
  return rows.map((r) => r.category).filter(Boolean) as string[]
}

export async function countPublishedBlogPosts(category?: string, topicTag?: string): Promise<number> {
  // Posts folded into another page (lib/blog-redirects.ts) 308 away — never list them.
  const conditions = [eq(blogPosts.status, "published"), notInArray(blogPosts.slug, REDIRECTED_BLOG_SLUGS)]
  if (category) conditions.push(eq(blogPosts.category, category))
  if (topicTag) conditions.push(sql`${blogPosts.tags} @> ${JSON.stringify([topicTag])}::jsonb`)
  const rows = await db
    .select({ count: sql<number>`count(*)` })
    .from(blogPosts)
    .where(and(...conditions))
  return Number(rows[0]?.count ?? 0)
}

/** Live homes created in the last `days` days (newest first) — the This Week briefing. */
export async function getNewListingsSince(days = 7, limit = 3): Promise<PropertyListing[]> {
  const rows = await db
    .select(listingColumns)
    .from(propertyListings)
    .innerJoin(businesses, eq(propertyListings.businessId, businesses.id))
    .where(
      and(
        liveListing(),
        eq(businesses.status, "approved"),
        gt(propertyListings.createdAt, sql`now() - (${days} || ' days')::interval`)
      )
    )
    .orderBy(desc(propertyListings.createdAt))
    .limit(limit)
  return rows.map(toListing)
}

export type DealEndingSoon = {
  id: number
  title: string
  discountText: string | null
  imageUrl: string | null
  expiresAt: Date
  business: { name: string; slug: string; coverUrl: string | null }
}

/** Active, unpaused deals whose expiry falls inside the next `days` days — "ending this week". */
export async function getDealsEndingWithin(days = 7, limit = 4, locale: Locale = "en"): Promise<DealEndingSoon[]> {
  const rows = await db
    .select({
      id: deals.id,
      title: deals.title,
      titleEs: deals.titleEs,
      discountText: deals.discountText,
      discountTextEs: deals.discountTextEs,
      imageUrl: deals.imageUrl,
      expiresAt: deals.expiresAt,
      bizName: businesses.name,
      bizSlug: businesses.slug,
      bizCover: businesses.coverUrl,
    })
    .from(deals)
    .innerJoin(businesses, eq(deals.businessId, businesses.id))
    .where(
      and(
        eq(businesses.status, "approved"),
        eq(deals.paused, false),
        gt(deals.expiresAt, sql`now()`),
        sql`${deals.expiresAt} <= now() + (${days} || ' days')::interval`
      )
    )
    .orderBy(deals.expiresAt)
    .limit(limit)
  return rows.map((r) => ({
    id: r.id,
    title: locale === "es" && r.titleEs ? r.titleEs : r.title,
    discountText: locale === "es" && r.discountTextEs ? r.discountTextEs : r.discountText,
    imageUrl: r.imageUrl,
    expiresAt: r.expiresAt,
    business: { name: r.bizName, slug: r.bizSlug, coverUrl: r.bizCover },
  }))
}

export async function getRecentBlogPosts(limit = 3, locale?: string): Promise<BlogPostCard[]> {
  return getPublishedBlogPosts(limit, 0, undefined, undefined, locale)
}

/**
 * Homepage "Lompoc News" rail: the newest news-desk stories plus the
 * "Learning from Lompoc" history pieces, newest first. Both are sourced,
 * Lompoc-only stories from the blog engine; guides and listicles stay off it.
 */
export const HOME_NEWS_CATEGORIES = ["local-news", "local-history"] as const

export async function getHomeNewsStories(limit = 5, locale?: string): Promise<BlogPostCard[]> {
  const rows = await db
    .select({
      id: blogPosts.id,
      slug: blogPosts.slug,
      title: esOr(locale, blogPosts.title, blogPosts.titleEs),
      titleEn: blogPosts.title,
      excerpt: esOr(locale, blogPosts.excerpt, blogPosts.excerptEs),
      imageUrl: blogPosts.imageUrl,
      category: blogPosts.category,
      tags: blogPosts.tags,
      authorName: blogPosts.authorName,
      publishedAt: blogPosts.publishedAt,
    })
    .from(blogPosts)
    .where(
      and(
        eq(blogPosts.status, "published"),
        notInArray(blogPosts.slug, REDIRECTED_BLOG_SLUGS),
        inArray(blogPosts.category, [...HOME_NEWS_CATEGORIES])
      )
    )
    .orderBy(desc(blogPosts.publishedAt))
    .limit(limit)
  return rows as BlogPostCard[]
}

export type RelatedBusinessCard = {
  name: string
  slug: string
  logoUrl: string | null
  categoryName: string | null
  photoUrl: string | null
  activeDealCount: number
}

/**
 * Other approved businesses in the same category, for internal linking.
 * Photo-first and randomized so every business page hands the visitor a fresh,
 * clickable next stop — the anti-dead-end rail.
 */
export async function getRelatedBusinesses(
  categoryId: number | null,
  excludeId: number,
  limit = 4
): Promise<RelatedBusinessCard[]> {
  if (categoryId == null) return []
  const rows = await db
    .select({
      name: businesses.name,
      slug: businesses.slug,
      logoUrl: businesses.logoUrl,
      categoryName: categories.name,
      photoUrl: sql<string | null>`coalesce(${businesses.coverUrl}, ${businesses.photosJson}->>0)`,
      activeDealCount: sql<number>`count(distinct ${deals.id}) filter (where ${deals.expiresAt} > now())::int`,
    })
    .from(businesses)
    .leftJoin(categories, eq(businesses.categoryId, categories.id))
    .leftJoin(deals, eq(deals.businessId, businesses.id))
    .where(
      and(
        eq(businesses.status, "approved"),
        eq(businesses.categoryId, categoryId),
        ne(businesses.id, excludeId)
      )
    )
    .groupBy(businesses.id, categories.id)
    .orderBy(
      sql`(coalesce(${businesses.coverUrl}, ${businesses.photosJson}->>0) is not null) desc`,
      sql`random()`
    )
    .limit(limit)
  return rows
}

// ---------- blog ↔ business recommendations ----------

export type BlogBusinessCard = {
  id: number
  name: string
  slug: string
  description: string | null
  logoUrl: string | null
  categoryName: string | null
  categorySlug: string | null
  activeDealCount: number
}

/**
 * Maps a blog post category to related business category slugs,
 * then returns up to `limit` approved businesses in those categories.
 */
const BLOG_CATEGORY_TO_BUSINESS_SLUGS: Record<string, string[]> = {
  "food-dining": ["restaurants", "food-drink", "bars", "coffee"],
  "wine-country": ["wineries", "bars", "food-drink"],
  "things-to-do": ["entertainment", "services", "activities", "restaurants"],
  "outdoor-adventures": ["services", "activities", "entertainment"],
  "community-guides": ["retail", "services", "health-beauty", "auto"],
  "local-history": ["entertainment", "services", "other"],
}

export async function getBusinessesForBlogCategory(
  blogCategory: string | null,
  limit = 3,
  locale: Locale = "en"
): Promise<BlogBusinessCard[]> {
  const slugs = blogCategory ? (BLOG_CATEGORY_TO_BUSINESS_SLUGS[blogCategory] ?? null) : null

  const rows = await db
    .select({
      id: businesses.id,
      name: businesses.name,
      slug: businesses.slug,
      description: businesses.description,
      descriptionEs: businesses.descriptionEs,
      logoUrl: businesses.logoUrl,
      categoryName: categories.name,
      categorySlug: categories.slug,
      activeDealCount: sql<number>`count(${deals.id}) filter (where ${deals.expiresAt} > now() and ${deals.paused} = false)::int`,
    })
    .from(businesses)
    .leftJoin(categories, eq(businesses.categoryId, categories.id))
    .leftJoin(deals, eq(deals.businessId, businesses.id))
    .where(
      and(
        eq(businesses.status, "approved"),
        slugs ? inArray(categories.slug, slugs) : undefined
      )
    )
    .groupBy(businesses.id, categories.id)
    .orderBy(
      sql`count(${deals.id}) filter (where ${deals.expiresAt} > now() and ${deals.paused} = false) desc`,
      businesses.name
    )
    .limit(limit)

  return localizeBusinessRows(locale, rows) as BlogBusinessCard[]
}

// ---------------------------------------------------------------------------
// Proximity linking — "what else is right there"
//
// Place pages and business pages point at each other by distance. This is what
// turns two separate directories into one map of the town: someone reading about
// Beattie Park sees the businesses around it, and someone on a business page sees
// what there is to do nearby.
//
// Distance is the spherical-law-of-cosines great-circle formula in miles,
// computed in SQL. At Lompoc's scale (a few miles across) it is exact enough,
// and it avoids a PostGIS dependency for what is ultimately a "nearby" list.
// ---------------------------------------------------------------------------

/** Miles between a fixed point and a row's lat/lng columns. */
function milesFrom(lat: number, lng: number, latCol: unknown, lngCol: unknown) {
  return sql<number>`
    3959 * acos(
      least(1.0,
        cos(radians(${lat})) * cos(radians(${latCol})) *
        cos(radians(${lngCol}) - radians(${lng})) +
        sin(radians(${lat})) * sin(radians(${latCol}))
      )
    )`
}

export type NearbyBusiness = {
  name: string
  slug: string
  address: string | null
  photoUrl: string | null
  categoryName: string | null
  categorySlug: string | null
  activeDealCount: number
  miles: number
}

/**
 * Approved businesses within `radiusMiles` of a point, closest first.
 * Address-less service-area members have no coordinates and are excluded by design —
 * "3 minutes from the park" has to mean something.
 */
export async function getBusinessesNearPoint(
  lat: number,
  lng: number,
  radiusMiles = 1.5,
  limit = 6,
  /** Activity title to suppress — the scraper has rows for some parks, and a place
   *  should never list itself as a business next door. */
  excludeTitle?: string
): Promise<NearbyBusiness[]> {
  const distance = milesFrom(lat, lng, businesses.lat, businesses.lng)
  const rows = await db
    .select({
      name: businesses.name,
      slug: businesses.slug,
      address: businesses.address,
      photoUrl: sql<string | null>`coalesce(${businesses.coverUrl}, ${businesses.photosJson}->>0)`,
      categoryName: categories.name,
      categorySlug: categories.slug,
      activeDealCount: sql<number>`count(${deals.id}) filter (where ${deals.expiresAt} > now() and ${deals.paused} = false)::int`,
      miles: distance,
    })
    .from(businesses)
    .leftJoin(categories, eq(businesses.categoryId, categories.id))
    .leftJoin(deals, eq(deals.businessId, businesses.id))
    .where(
      and(
        eq(businesses.status, "approved"),
        sql`${businesses.lat} is not null and ${businesses.lng} is not null`,
        sql`${distance} <= ${radiusMiles}`,
        // Scraped listings that announce their own closure are not a recommendation.
        sql`${businesses.name} !~* 'perman(a|e)ntly clos'`,
        excludeTitle ? ne(businesses.name, excludeTitle) : undefined
      )
    )
    .groupBy(businesses.id, categories.id)
    .orderBy(distance)
    .limit(limit)
  return rows
}

export type NearbyActivity = {
  title: string
  slug: string
  category: string
  imageUrl: string | null
  address: string | null
  miles: number
}

/** Other places to go, closest first. Pass `excludeSlug` when linking from an activity page. */
export async function getActivitiesNearPoint(
  lat: number,
  lng: number,
  limit = 4,
  excludeSlug?: string,
  locale?: string
): Promise<NearbyActivity[]> {
  const distance = milesFrom(lat, lng, activities.lat, activities.lng)
  const rows = await db
    .select({
      title: sql<string>`coalesce(${esOr(locale, activities.title, activities.titleEs)}, ${activities.title})`,
      slug: activities.slug,
      category: activities.category,
      imageUrl: activities.imageUrl,
      address: activities.address,
      miles: distance,
    })
    .from(activities)
    .where(
      and(
        sql`${activities.lat} is not null and ${activities.lng} is not null`,
        excludeSlug ? ne(activities.slug, excludeSlug) : undefined
      )
    )
    .orderBy(distance)
    .limit(limit)
  return rows
}

import {
  pgTable,
  pgEnum,
  serial,
  text,
  varchar,
  integer,
  boolean,
  date,
  timestamp,
  doublePrecision,
  real,
  jsonb,
  primaryKey,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core"

// ---------- enums ----------
export const userRole = pgEnum("user_role", ["local", "business", "admin"])
export const businessStatus = pgEnum("business_status", [
  "pending",
  "approved",
  "rejected",
  // Permanently closed in the real world — unpublished, but never shown in the
  // admin approval queue, so a closure can't be resurrected by an approve tap.
  "closed",
])
export const dealType = pgEnum("deal_type", [
  "coupon",
  "special",
  "announcement",
])
export const subscriptionTier = pgEnum("subscription_tier", [
  "free",
  "standard",
  "premium",
])
export const subscriptionStatus = pgEnum("subscription_status", [
  "active",
  "past_due",
  "canceled",
  "trialing",
])
export const feedPostType = pgEnum("feed_post_type", ["for_sale", "info"])
export const feedPostStatus = pgEnum("feed_post_status", [
  "pending",
  "approved",
  "rejected",
  "expired",
  "sold",
])
export const couponClaimStatus = pgEnum("coupon_claim_status", [
  "claimed",
  "redeemed",
  "void",
])

// ---------- users ----------
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: text("password_hash"),
  /** @deprecated Google OAuth was removed; column kept for rollback safety. Will be dropped in a future migration. */
  googleId: varchar("google_id", { length: 255 }).unique(),
  locale: varchar("locale", { length: 5 }).notNull().default("en"),
  role: userRole("role").notNull().default("local"),
  name: varchar("name", { length: 200 }),
  emailVerified: timestamp("email_verified", { withTimezone: true }),
  city: varchar("city", { length: 100 }),
  zip: varchar("zip", { length: 20 }),
  interestsJson: jsonb("interests_json"),
  notificationEmails: boolean("notification_emails").notNull().default(true),
  // Lompoc Sales (Sep 2026): set by an admin when a seller abuses the marketplace;
  // a blocked user cannot post a listing. NULL = in good standing.
  salesBlockedAt: timestamp("sales_blocked_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

// ---------- categories ----------
export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  icon: varchar("icon", { length: 50 }),
})

// ---------- businesses ----------
export const businesses = pgTable(
  "businesses",
  {
    id: serial("id").primaryKey(),
    ownerUserId: integer("owner_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 200 }).notNull(),
    slug: varchar("slug", { length: 200 }).notNull(),
    description: text("description"),
    categoryId: integer("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    address: text("address"),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    phone: varchar("phone", { length: 50 }),
    website: varchar("website", { length: 500 }),
    hoursJson: jsonb("hours_json"),
    hoursSource: text("hours_source"), // 'google' | 'owner' | null
    hoursSyncedAt: timestamp("hours_synced_at", { withTimezone: true }),
    googlePlaceId: varchar("google_place_id", { length: 255 }),
    logoUrl: varchar("logo_url", { length: 1000 }),
    coverUrl: varchar("cover_url", { length: 1000 }),
    photosJson: jsonb("photos_json"),
    about: text("about"),
    aboutSource: text("about_source"), // 'google' | 'owner' | null
    descriptionEs: text("description_es"),
    aboutEs: text("about_es"),
    // Search-result title descriptor ("Cupcakes & Custom Cakes"); null = "Lompoc, CA".
    seoDescriptor: text("seo_descriptor"),
    seoDescriptorEs: text("seo_descriptor_es"),
    amenitiesJson: jsonb("amenities_json"),
    amenitiesSource: text("amenities_source"), // 'google' | 'owner' | null
    email: varchar("email", { length: 320 }), // primary contact email
    emailsJson: jsonb("emails_json"), // string[] of all emails found on the site
    emailSource: text("email_source"), // 'scraped' | 'owner' | null
    instagramUrl: varchar("instagram_url", { length: 500 }),
    facebookUrl: varchar("facebook_url", { length: 500 }),
    tiktokUrl: varchar("tiktok_url", { length: 500 }),
    youtubeUrl: varchar("youtube_url", { length: 500 }),
    yelpUrl: varchar("yelp_url", { length: 500 }),
    googleBusinessUrl: varchar("google_business_url", { length: 500 }),
    ownerFullName: varchar("owner_full_name", { length: 200 }),
    planOverride: subscriptionTier("plan_override"),
    // Category Exclusive product: at most one approved business per category may
    // set this true (enforced by partial unique index businesses_exclusive_category_idx).
    // An exclusive owner always wins its category spotlight and is pinned first
    // in the search sponsor row.
    sponsorExclusive: boolean("sponsor_exclusive").notNull().default(false),
    gracePeriodEndsAt: timestamp("grace_period_ends_at", { withTimezone: true }),
    status: businessStatus("status").notNull().default("pending"),
    stripeConnectAccountId: varchar("stripe_connect_account_id", { length: 200 }),
    stripeConnectOnboardingComplete: boolean("stripe_connect_onboarding_complete").notNull().default(false),
    // Last time we sent this owner a re-engagement nudge — throttles the cron.
    lastReengagedAt: timestamp("last_reengaged_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    slugIdx: uniqueIndex("businesses_slug_idx").on(t.slug),
    googlePlaceIdIdx: uniqueIndex("businesses_google_place_id_idx").on(t.googlePlaceId),
  })
)

// ---------- deals ----------
export const deals = pgTable("deals", {
  id: serial("id").primaryKey(),
  businessId: integer("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "cascade" }),
  type: dealType("type").notNull().default("coupon"),
  title: varchar("title", { length: 300 }).notNull(),
  description: text("description"),
  imageUrl: varchar("image_url", { length: 1000 }),
  discountText: varchar("discount_text", { length: 200 }),
  terms: text("terms"),
  titleEs: varchar("title_es", { length: 300 }),
  descriptionEs: text("description_es"),
  termsEs: text("terms_es"),
  discountTextEs: varchar("discount_text_es", { length: 200 }),
  startsAt: timestamp("starts_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  viewCount: integer("view_count").notNull().default(0),
  clickCount: integer("click_count").notNull().default(0),
  paused: boolean("paused").notNull().default(false),
  // Caps are evaluated at CLAIM time so a code in a customer's hand always works.
  maxRedemptions: integer("max_redemptions"),
  maxPerDay: integer("max_per_day"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

/**
 * One row per customer per coupon. This is the source of truth for redemption —
 * unlike the old self-reported deal_events, a row only reaches "redeemed" when a
 * staff member confirms it at the counter.
 */
export const couponClaims = pgTable(
  "coupon_claims",
  {
    id: serial("id").primaryKey(),
    dealId: integer("deal_id")
      .notNull()
      .references(() => deals.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    code: varchar("code", { length: 12 }).notNull(),
    status: couponClaimStatus("status").notNull().default("claimed"),
    claimedAt: timestamp("claimed_at", { withTimezone: true }).notNull().defaultNow(),
    redeemedAt: timestamp("redeemed_at", { withTimezone: true }),
    // which staff account confirmed it — the audit trail that makes counts trustworthy
    redeemedBy: integer("redeemed_by").references(() => users.id, { onDelete: "set null" }),
  },
  (t) => ({
    // Guarantees enforced by the database, not by application logic, so they
    // cannot be raced or bypassed by a double-submit.
    codeUnique: uniqueIndex("coupon_claims_code_unique").on(t.code),
    onePerCustomer: uniqueIndex("coupon_claims_deal_user_unique").on(t.dealId, t.userId),
  })
)

// ---------- favorites ----------
export const favorites = pgTable(
  "favorites",
  {
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    dealId: integer("deal_id")
      .notNull()
      .references(() => deals.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.userId, t.dealId] }),
  })
)

// ---------- property listings (real estate) ----------
export const listingType = pgEnum("listing_type", ["for-sale", "for-rent"])

export const propertyListings = pgTable("property_listings", {
  id: serial("id").primaryKey(),
  businessId: integer("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "cascade" }),
  type: listingType("type").notNull(),
  title: varchar("title", { length: 300 }).notNull(),
  description: text("description"),
  priceCents: integer("price_cents").notNull(),
  beds: integer("beds"),
  baths: doublePrecision("baths"),
  sqft: integer("sqft"),
  address: text("address"),
  imageUrl: varchar("image_url", { length: 1000 }),
  status: varchar("status", { length: 20 }).notNull().default("active"),
  zpid: varchar("zpid", { length: 50 }).unique(),
  detailUrl: varchar("detail_url", { length: 1000 }),
  lat: doublePrecision("lat"),
  lng: doublePrecision("lng"),
  photosJson: jsonb("photos_json"),
  yearBuilt: integer("year_built"),
  lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),
  // Realtor-input market (Sep 2026): open-house date shown on the listing, and an
  // expiry so stale homes fall off /homes unless the agent renews them.
  openHouseAt: timestamp("open_house_at", { withTimezone: true }),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  // house | condo | townhome | manufactured | land | multi-family (Zillow-style form, Sep 2026)
  homeType: varchar("home_type", { length: 24 }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

// ---------- listing expiry reminders (real estate) ----------
// One row per (listing, expiry) the "expires in 7 days" email went out for — the
// unique key IS the idempotency guard (insert-before-send, ON CONFLICT DO NOTHING).
// A renewal moves expires_at, so the next cycle gets its own reminder. Kept as its
// own table (not a column on property_listings) so existing listing queries never
// depend on migration 0035 being applied.
export const listingExpiryReminders = pgTable(
  "listing_expiry_reminders",
  {
    id: serial("id").primaryKey(),
    listingId: integer("listing_id")
      .notNull()
      .references(() => propertyListings.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    email: varchar("email", { length: 320 }).notNull(),
    locale: varchar("locale", { length: 5 }).notNull().default("en"),
    resendId: varchar("resend_id", { length: 100 }),
    sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    listingExpiryUniq: uniqueIndex("listing_expiry_reminders_listing_expiry_uniq").on(t.listingId, t.expiresAt),
  })
)

// ---------- listing leads (real estate) ----------
// A buyer's tour or contact request from a home page or an agent profile. The
// agent gets it by email (hello@ copied) and the dashboard counts it — leads are
// the number a Plus real-estate member is buying.
export const listingLeads = pgTable("listing_leads", {
  id: serial("id").primaryKey(),
  businessId: integer("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "cascade" }),
  listingId: integer("listing_id").references(() => propertyListings.id, { onDelete: "set null" }),
  kind: varchar("kind", { length: 16 }).notNull().default("contact"), // 'showing' | 'contact'
  name: varchar("name", { length: 200 }).notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  phone: varchar("phone", { length: 50 }),
  message: text("message"),
  preferredTime: varchar("preferred_time", { length: 200 }),
  sourcePath: varchar("source_path", { length: 300 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  emailedAt: timestamp("emailed_at", { withTimezone: true }),
})

// ---------- business claims ----------
export const businessClaims = pgTable("business_claims", {
  id: serial("id").primaryKey(),
  businessId: integer("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "cascade" }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  status: varchar("status", { length: 20 }).notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

// ---------- subscriptions ----------
export const subscriptions = pgTable("subscriptions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" })
    .unique(),
  stripeCustomerId: varchar("stripe_customer_id", { length: 200 }).unique(),
  stripeSubscriptionId: varchar("stripe_subscription_id", { length: 200 }).unique(),
  tier: subscriptionTier("tier").notNull().default("free"),
  status: subscriptionStatus("status").notNull().default("trialing"),
  currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
  cancelAtPeriodEnd: integer("cancel_at_period_end").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

// ---------- events ----------
export const eventCategory = pgEnum("event_category", [
  "community",
  "business-launch",
  "festival",
  "arts",
  "food",
  "sports",
  "market",
  "other",
])
export const eventStatus = pgEnum("event_status", [
  "pending",
  "approved",
  "cancelled",
])

export const events = pgTable(
  "events",
  {
    id: serial("id").primaryKey(),
    title: varchar("title", { length: 300 }).notNull(),
    description: text("description"),
    titleEs: varchar("title_es", { length: 300 }),
    descriptionEs: text("description_es"),
    location: varchar("location", { length: 500 }),
    imageUrl: varchar("image_url", { length: 1000 }),
    category: eventCategory("category").notNull().default("other"),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    businessId: integer("business_id").references(() => businesses.id, {
      onDelete: "set null",
    }),
    submittedByUserId: integer("submitted_by_user_id").references(
      () => users.id,
      { onDelete: "set null" }
    ),
    status: eventStatus("status").notNull().default("pending"),
    source: varchar("source", { length: 50 }).notNull().default("user"),
    externalId: varchar("external_id", { length: 255 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    sourceExternalIdx: uniqueIndex("events_source_external_id_idx").on(
      t.source,
      t.externalId
    ),
  })
)

// ---------- deal events ----------
export const dealEventType = pgEnum("deal_event_type", [
  "view",
  "click",
  "claim",
  "redeem",
])

export const dealEvents = pgTable("deal_events", {
  id: serial("id").primaryKey(),
  dealId: integer("deal_id")
    .notNull()
    .references(() => deals.id, { onDelete: "cascade" }),
  userId: integer("user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  eventType: dealEventType("event_type").notNull(),
  sessionId: varchar("session_id", { length: 100 }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

// ---------- activities ----------
export const activities = pgTable(
  "activities",
  {
    id: serial("id").primaryKey(),
    title: varchar("title", { length: 300 }).notNull(),
    slug: varchar("slug", { length: 300 }).notNull(),
    category: varchar("category", { length: 100 }).notNull(),
    description: text("description"),
    address: varchar("address", { length: 500 }),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    imageUrl: varchar("image_url", { length: 1000 }),
    photosJson: jsonb("photos_json"), // gallery photos (photo #1 == imageUrl when set)
    tips: text("tips"),
    seasonality: varchar("seasonality", { length: 200 }),
    // Spanish copy. Rendered on /es/activities/* when present; falls back to the
    // English column when it isn't, so a half-translated row still renders.
    descriptionEs: text("description_es"),
    tipsEs: text("tips_es"),
    seasonalityEs: varchar("seasonality_es", { length: 200 }),
    titleEs: varchar("title_es", { length: 300 }),
    sourceUrl: varchar("source_url", { length: 1000 }),
    featured: boolean("featured").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    slugIdx: uniqueIndex("activities_slug_idx").on(t.slug),
  })
)

// ---------- password reset tokens ----------
export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  token: varchar("token", { length: 100 }).notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

// ---------- business follows ----------
export const businessFollows = pgTable(
  "business_follows",
  {
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    businessId: integer("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.userId, t.businessId] }),
  })
)

// ---------- telegram ----------
export const telegramSettings = pgTable("telegram_settings", {
  key: varchar("key", { length: 100 }).primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const telegramMessages = pgTable("telegram_messages", {
  id: serial("id").primaryKey(),
  chatId: varchar("chat_id", { length: 50 }).notNull(),
  fromName: varchar("from_name", { length: 200 }),
  fromUsername: varchar("from_username", { length: 200 }),
  text: text("text").notNull(),
  readAt: timestamp("read_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

// ---------- blog posts ----------
export const blogPostStatus = pgEnum("blog_post_status", [
  "draft",
  "published",
])

export const blogPosts = pgTable(
  "blog_posts",
  {
    id: serial("id").primaryKey(),
    slug: varchar("slug", { length: 300 }).notNull(),
    title: varchar("title", { length: 500 }).notNull(),
    excerpt: text("excerpt"),
    content: text("content").notNull(),
    imageUrl: varchar("image_url", { length: 1000 }),
    category: varchar("category", { length: 100 }),
    tags: jsonb("tags").$type<string[]>(),
    status: blogPostStatus("status").notNull().default("draft"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    authorName: varchar("author_name", { length: 200 }),
    metaDescription: text("meta_description"),
    titleEs: varchar("title_es", { length: 500 }),
    excerptEs: text("excerpt_es"),
    contentEs: text("content_es"),
    metaDescriptionEs: text("meta_description_es"),
    // Where a news story's facts came from: [{ name, url, kind: "primary" | "outlet" }]
    sources: jsonb("sources").$type<{ name: string; url: string; kind: "primary" | "outlet" }[]>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    slugIdx: uniqueIndex("blog_posts_slug_idx").on(t.slug),
  })
)

// ---------- garage sales ----------
export const garageSaleStatus = pgEnum("garage_sale_status", [
  "active",
  "expired",
  "removed",
])

/**
 * @deprecated 2026-04-24 — replaced by `feedPosts` (Phase 5 Town Feed).
 * Kept read-only for one release; will be dropped in a follow-up migration.
 * New code MUST use `feedPosts`. See docs/superpowers/specs/2026-04-24-town-feed-design.md.
 */
export const garageSales = pgTable("garage_sales", {
  id: serial("id").primaryKey(),
  postedByUserId: integer("posted_by_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  address: text("address").notNull(),
  lat: doublePrecision("lat"),
  lng: doublePrecision("lng"),
  description: text("description").notNull(),
  descriptionEs: text("description_es"),
  startDate: timestamp("start_date", { withTimezone: true }).notNull(),
  endDate: timestamp("end_date", { withTimezone: true }).notNull(),
  startTime: varchar("start_time", { length: 10 }),
  endTime: varchar("end_time", { length: 10 }),
  itemCategories: jsonb("item_categories").$type<string[]>(),
  photos: jsonb("photos").$type<string[]>(),
  status: garageSaleStatus("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

// ---------- subscribers ----------
export const subscribers = pgTable("subscribers", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  locale: varchar("locale", { length: 5 }).notNull().default("en"),
  confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
  unsubscribeToken: varchar("unsubscribe_token", { length: 100 })
    .notNull()
    .unique(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

// ---------- analytics events ----------
export const analyticsEvents = pgTable(
  "analytics_events",
  {
    id: serial("id").primaryKey(),
    eventName: text("event_name").notNull(),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    sessionId: varchar("session_id", { length: 36 }),
    targetType: text("target_type"),
    targetId: integer("target_id"),
    props: jsonb("props"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    analyticsEventsNameCreatedIdx: index("analytics_events_name_created_idx").on(t.eventName, t.createdAt),
    analyticsEventsUserCreatedIdx: index("analytics_events_user_created_idx").on(t.userId, t.createdAt),
    analyticsEventsSessionCreatedIdx: index("analytics_events_session_created_idx").on(t.sessionId, t.createdAt),
    analyticsEventsTargetIdx: index("analytics_events_target_idx").on(t.targetType, t.targetId),
  })
)

// ---------- feed posts ----------
export const feedPosts = pgTable(
  "feed_posts",
  {
    id: serial("id").primaryKey(),
    postedByUserId: integer("posted_by_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: feedPostType("type").notNull(),

    // Common
    title: varchar("title", { length: 200 }).notNull(),
    description: text("description"),
    photos: jsonb("photos"), // string[] of Vercel Blob URLs (0–4)

    // for_sale only
    priceCents: integer("price_cents"),
    saleStartsAt: timestamp("sale_starts_at", { withTimezone: true }),
    saleEndsAt: timestamp("sale_ends_at", { withTimezone: true }),

    // Optional location
    address: varchar("address", { length: 300 }),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),

    // Moderation
    status: feedPostStatus("status").notNull().default("pending"),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    approvedByUserId: integer("approved_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    rejectionReason: text("rejection_reason"),

    // Highlight
    isFeatured: boolean("is_featured").notNull().default(false),

    // Lifecycle
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    statusExpiresIdx: index("feed_posts_status_expires_idx").on(t.status, t.expiresAt),
    typeStatusIdx: index("feed_posts_type_status_idx").on(t.type, t.status),
    postedByIdx: index("feed_posts_posted_by_idx").on(t.postedByUserId),
  })
)

// ---------- support tickets ----------
export const ticketCategory = pgEnum("ticket_category", [
  "bug",
  "billing",
  "feature",
  "question",
  "other",
])
export const ticketStatus = pgEnum("ticket_status", [
  "open",
  "in_progress",
  "resolved",
])

export const supportTickets = pgTable("support_tickets", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  businessId: integer("business_id").references(() => businesses.id, {
    onDelete: "set null",
  }),
  category: ticketCategory("category").notNull().default("bug"),
  subject: varchar("subject", { length: 200 }).notNull(),
  message: text("message").notNull(),
  status: ticketStatus("status").notNull().default("open"),
  adminNote: text("admin_note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
})

// ---------- email suppressions (unsubscribes / bounces) ----------
// One row per opted-out address. Every outbound campaign checks this list and
// skips anyone here — a one-click unsubscribe (or a bounce) is honored forever.
export const emailSuppressions = pgTable(
  "email_suppressions",
  {
    id: serial("id").primaryKey(),
    email: varchar("email", { length: 320 }).notNull(),
    reason: varchar("reason", { length: 40 }).notNull().default("unsubscribe"),
    source: varchar("source", { length: 40 }).notNull().default("email_link"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    emailUniq: uniqueIndex("email_suppressions_email_uniq").on(t.email),
  })
)

// ---------- cron run log ----------
// One row per scheduled-job execution, so admins can see what ran, when, and
// its result (e.g. how many re-engagement or digest emails went out).
export const cronRuns = pgTable(
  "cron_runs",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 80 }).notNull(),
    ok: boolean("ok").notNull().default(true),
    result: jsonb("result"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    nameCreatedIdx: index("cron_runs_name_created_idx").on(t.name, t.createdAt),
  })
)

/**
 * Raw material for the news desk: headlines harvested daily from local RSS
 * feeds. Never published directly — a human/editor session turns the good
 * ones into original stories with source-credit links. One fetch per feed
 * per day keeps us invisible to any rate limit.
 */
export const newsLeads = pgTable(
  "news_leads",
  {
    id: serial("id").primaryKey(),
    title: varchar("title", { length: 500 }).notNull(),
    url: varchar("url", { length: 1000 }).notNull().unique(),
    source: varchar("source", { length: 100 }).notNull(),
    summary: text("summary"),
    topicGuess: varchar("topic_guess", { length: 50 }),
    // primary = official announcements / public records read directly; outlet = a news publisher's report
    kind: varchar("kind", { length: 16 }).notNull().default("outlet"),
    status: varchar("status", { length: 20 }).notNull().default("new"), // new | used | dismissed
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    statusIdx: index("news_leads_status_idx").on(t.status, t.createdAt),
  })
)

// ---------- Lompoc football (varsity schedules + results, synced from MaxPreps) ----------
export const footballGames = pgTable(
  "football_games",
  {
    id: serial("id").primaryKey(),
    school: varchar("school", { length: 16 }).notNull(), // 'lompoc' | 'cabrillo'
    season: integer("season").notNull(),
    gameDate: date("game_date").notNull(),
    kickoff: varchar("kickoff", { length: 20 }),
    opponent: varchar("opponent", { length: 120 }).notNull(),
    homeAway: varchar("home_away", { length: 8 }).notNull().default("home"), // 'home' | 'away' | 'neutral'
    venue: varchar("venue", { length: 200 }),
    leagueGame: boolean("league_game").notNull().default(false),
    result: varchar("result", { length: 1 }), // 'W' | 'L' | 'T'
    scoreFor: integer("score_for"),
    scoreAgainst: integer("score_against"),
    maxprepsUrl: varchar("maxpreps_url", { length: 500 }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    schoolDateIdx: index("football_games_school_date_idx").on(t.school, t.gameDate),
    schoolUrlIdx: uniqueIndex("football_games_school_url_idx").on(t.school, t.maxprepsUrl),
  })
)

// ---------- Lompoc Sales (marketplace) ----------
// docs/superpowers/specs/2026-09-25-sales-marketplace-design.md. A local posts a
// garage sale, a used couch, a truck; an admin approves it; buyers reach the seller
// through an email relay. The seller's address never leaves the server.
export const saleKind = pgEnum("sale_kind", ["item", "garage-sale", "vehicle"])
export const saleStatus = pgEnum("sale_status", [
  "pending",
  "active",
  "sold",
  "expired",
  "hidden",
  "rejected",
])

export type SaleVehicleAttrs = {
  year?: number
  make?: string
  model?: string
  mileage?: number
  transmission?: "automatic" | "manual"
}

export const saleListings = pgTable(
  "sale_listings",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: saleKind("kind").notNull(),
    category: varchar("category", { length: 32 }).notNull(),
    title: varchar("title", { length: 120 }).notNull(),
    description: text("description").notNull(),
    descriptionEs: text("description_es"),
    priceCents: integer("price_cents"),
    priceType: varchar("price_type", { length: 8 }).notNull().default("fixed"), // fixed | obo | free
    condition: varchar("condition", { length: 12 }), // new | like-new | good | fair
    attrs: jsonb("attrs").$type<SaleVehicleAttrs>(),
    photos: jsonb("photos").$type<string[]>().notNull().default([]),
    address: text("address"),
    area: varchar("area", { length: 60 }),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    contactPhone: varchar("contact_phone", { length: 30 }),
    showPhone: boolean("show_phone").notNull().default(false),
    status: saleStatus("status").notNull().default("pending"),
    rejectReason: text("reject_reason"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    viewCount: integer("view_count").notNull().default(0),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    approvedBy: integer("approved_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    statusExpiresIdx: index("sale_listings_status_expires_idx").on(t.status, t.expiresAt),
    categoryStatusIdx: index("sale_listings_category_status_idx").on(t.category, t.status),
    userIdx: index("sale_listings_user_idx").on(t.userId),
  })
)

// Buyer → seller, relayed by email (reply-to = buyer). One row per message so the
// per-listing / per-email daily rate limit is a count, not a guess.
export const saleMessages = pgTable("sale_messages", {
  id: serial("id").primaryKey(),
  listingId: integer("listing_id")
    .notNull()
    .references(() => saleListings.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 200 }).notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  phone: varchar("phone", { length: 50 }),
  message: text("message").notNull(),
  sourcePath: varchar("source_path", { length: 300 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  emailedAt: timestamp("emailed_at", { withTimezone: true }),
})

// "Report this listing" — phase 2 UI; the table ships with phase 1 so the schema is settled.
export const saleReports = pgTable("sale_reports", {
  id: serial("id").primaryKey(),
  listingId: integer("listing_id")
    .notNull()
    .references(() => saleListings.id, { onDelete: "cascade" }),
  reporterUserId: integer("reporter_user_id").references(() => users.id, { onDelete: "set null" }),
  reporterEmail: varchar("reporter_email", { length: 320 }),
  reason: varchar("reason", { length: 40 }).notNull(), // scam | prohibited | wrong-category | duplicate | other
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
})

// One-click "verify your email" links. Signup never set users.email_verified
// (0 of 69 accounts on Sep 25 2026), and a verified address is the price of
// posting a sale — so the first post attempt sends one of these.
export const emailVerificationTokens = pgTable("email_verification_tokens", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  token: varchar("token", { length: 100 }).notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
})

// ---------- bug reports ----------
// "Report a bug" from the error page, the 404 page, or the footer. Anyone can file one
// (no account needed); the route + error message are captured automatically so a
// report is reproducible. Every report is a signal that makes the platform smarter.
export const bugReports = pgTable("bug_reports", {
  id: serial("id").primaryKey(),
  route: varchar("route", { length: 500 }),
  errorMessage: text("error_message"),
  digest: varchar("digest", { length: 100 }),
  description: text("description").notNull(),
  email: varchar("email", { length: 320 }),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  userAgent: varchar("user_agent", { length: 400 }),
  locale: varchar("locale", { length: 5 }),
  source: varchar("source", { length: 16 }).notNull().default("error"), // 'error' | 'not_found' | 'footer'
  status: varchar("status", { length: 16 }).notNull().default("new"), // 'new' | 'fixed' | 'ignored'
  adminNote: text("admin_note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
})

// ---------- keyword positions (Google Search Console) ----------
// docs/superpowers/specs/2026-09-30-keyword-positions-design.md
// gsc_daily mirrors the Search Analytics API (date × query × page); every pull
// re-fetches the last 4 days and upserts, because Google's numbers lag ~2 days.
export const gscDaily = pgTable(
  "gsc_daily",
  {
    id: serial("id").primaryKey(),
    date: date("date").notNull(),
    query: text("query").notNull(),
    page: text("page").notNull(),
    clicks: integer("clicks").notNull().default(0),
    impressions: integer("impressions").notNull().default(0),
    ctr: real("ctr").notNull().default(0),
    position: real("position").notNull().default(0),
    fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    dateQueryPageIdx: uniqueIndex("gsc_daily_date_query_page_idx").on(t.date, t.query, t.page),
    queryDateIdx: index("gsc_daily_query_date_idx").on(t.query, t.date),
    pageDateIdx: index("gsc_daily_page_date_idx").on(t.page, t.date),
  })
)

// The searches we care about, for the town and for each member ("our clients"):
// a member can have many keywords. keyword is lower-cased + trimmed.
export const trackedKeywords = pgTable("tracked_keywords", {
  id: serial("id").primaryKey(),
  keyword: text("keyword").notNull().unique(),
  targetPath: text("target_path"),
  businessId: integer("business_id").references(() => businesses.id, { onDelete: "set null" }),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
})

// ---------- likes ----------
// One-tap hearts on businesses and deals, no account needed. A like belongs to
// a device (random id kept in the browser), so the count is a community signal,
// not a strict vote. ip_hash exists only to rate-limit; the raw IP is never stored.
export const likes = pgTable(
  "likes",
  {
    id: serial("id").primaryKey(),
    targetType: text("target_type").notNull(), // "business" | "deal"
    targetId: integer("target_id").notNull(),
    deviceId: varchar("device_id", { length: 36 }).notNull(),
    ipHash: varchar("ip_hash", { length: 64 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    likesTargetDeviceIdx: uniqueIndex("likes_target_device_idx").on(t.targetType, t.targetId, t.deviceId),
    likesTargetCreatedIdx: index("likes_target_created_idx").on(t.targetType, t.targetId, t.createdAt),
    likesIpCreatedIdx: index("likes_ip_created_idx").on(t.ipHash, t.createdAt),
  })
)

// ---------- search requests ("Can't find it? Ask Lompoc") ----------
// A search came back empty or thin and the person asked us to find it. One row per ask;
// the admin Requests page groups them by lower(query). ip_hash is sha256(ip + AUTH_SECRET),
// never the raw IP. Migration: 0034_search_requests.sql.
export const searchRequests = pgTable(
  "search_requests",
  {
    id: serial("id").primaryKey(),
    query: text("query").notNull(),
    locale: text("locale").notNull().default("en"),
    contact: text("contact"), // optional email the person left
    sessionId: varchar("session_id", { length: 36 }),
    ipHash: varchar("ip_hash", { length: 64 }),
    status: text("status").notNull().default("open"), // 'open' | 'answered' | 'dismissed'
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    searchRequestsStatusCreatedIdx: index("search_requests_status_created_idx").on(t.status, t.createdAt),
  })
)

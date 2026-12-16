export type EventName =
  | "page_viewed"
  | "search_run"
  | "search_pick"
  | "map_pin_clicked"
  | "business_page_viewed"
  | "local_signup"
  | "digest_subscribed"
  | "favorite_added"
  | "like_added"
  | "business_signup"
  | "business_profile_saved"
  | "business_claim_submitted"
  | "business_claim_approved"
  | "first_deal_posted"
  | "paid_upgrade"
  | "deal_view"
  | "deal_click"
  | "deal_claim"
  | "deal_redeem"
  // Outbound clicks — the only events that mean a real-world visit. A pageview says a listing was
  // looked at; these say it did its job, and they are what an owner is actually buying.
  | "website_click"
  | "phone_click"
  | "directions_click"
  | "map_click"
  | "social_click"
  | "reviews_click"
  // A buyer asked an agent for a tour or sent a message from a home page / agent profile.
  | "lead_created"
  // Someone used a "stay connected" action on the Lompoc Football page (alerts, follow, share, photos, calendar).
  | "football_connect"
  | "client_error"
  // A visitor filed a "Report a bug" (error page, 404, or footer).
  | "bug_report"
  // A search had no answer and the visitor tapped "Ask Lompoc" to request it.
  | "search_request"

/** Every outbound action, so a listing's real-world referrals can be counted in one query. */
export const OUTBOUND_EVENTS = [
  "website_click",
  "phone_click",
  "directions_click",
  "map_click",
  "social_click",
  "reviews_click",
] as const

export interface EventProps {
  /** Any public page that is NOT a business page (those fire business_page_viewed server-side). */
  page_viewed: { path: string; locale: "en" | "es"; referrer?: string }
  search_run: { query: string; resultCount: number; locale: "en" | "es" }
  /** A suggestion chosen in the instant search box — what people type and where it takes them. */
  search_pick: { query: string; kind: "business" | "category" | "wordPage" | "deal" | "query"; target: string }
  map_pin_clicked: { from: "map" | "list" }
  business_page_viewed: { locale: "en" | "es"; referrer?: string }
  local_signup: { via: "email" | "google" }
  digest_subscribed: { doubleOptIn: boolean }
  favorite_added: Record<string, never>
  /** A one-tap heart on a business or deal (no account needed). */
  like_added: Record<string, never>
  business_signup: { via: "email" | "google" }
  business_profile_saved: { firstSave: boolean }
  business_claim_submitted: Record<string, never>
  business_claim_approved: { adminUserId: number }
  first_deal_posted: { dealId: number; type: "coupon" | "special" | "announcement" }
  paid_upgrade: { tier: "standard" | "premium"; priceUsdCents: number }
  deal_view: Record<string, never>
  deal_click: Record<string, never>
  deal_claim: Record<string, never>
  deal_redeem: Record<string, never>
  website_click: { slug: string; category?: string }
  phone_click: { slug: string; category?: string }
  directions_click: { slug: string; category?: string }
  map_click: { slug: string; category?: string }
  social_click: { slug: string; category?: string; detail?: string }
  reviews_click: { slug: string; category?: string }
  lead_created: { slug: string; kind: "showing" | "contact"; listingId?: number }
  football_connect: { action: "alerts" | "follow" | "share" | "photos" | "calendar"; detail?: string }
  client_error: { route: string; message: string; digest?: string | null }
  bug_report: { route: string; source: "error" | "not_found" | "footer"; reportId: number }
  /** "Can't find it? Ask Lompoc" — the search that had no answer, as the person typed it. */
  search_request: { query: string; locale: "en" | "es" }
}

export type EventPropsFor<N extends EventName> = EventProps[N]

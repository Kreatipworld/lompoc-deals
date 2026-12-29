import type { CategoryId } from "./map-categories"

export interface POI {
  id: string
  name: string
  lat: number
  lng: number
  category: CategoryId
  highlight: string
  slug: string
  rating?: number
  price?: string
  type?: string
  /** Official Partner (premium) — gets a distinct, prominent marker. */
  partner?: boolean
  /** Wine / liquor / bar business: listed, but never name-labelled on the map. */
  alcohol?: boolean
  /** "home" = a property listing pin (category "homes"); absent/"business" = a business. */
  kind?: "business" | "home"
  listingId?: number
  listingType?: "for-sale" | "for-rent"
  /** Home: listing photo. Business: cover_url, else the first gallery photo. */
  imageUrl?: string | null
  address?: string | null
  /** "3 bd | 2 ba | 1,496 sqft" */
  facts?: string
  /** Listing agent / brokerage name */
  agent?: string
}

// Alcohol businesses stay on the map (they are real Lompoc businesses) but are
// never promoted: no name label on the map by default, and their category chip
// sits last. Owner rule (Oct 7 2026): "we can't promote alcohol."
const ALCOHOL_NAME =
  /\b(wines?|winery|wineries|vineyards?|cellars?|liquors?|saloon|taproom|tap room|brewery|brewing|brewhouse|distillery|spirits|cocktails?|tavern|pub|bar)\b/i
// "Juice bar", "nail bar", "salad bar"… are not alcohol.
const NOT_ALCOHOL_BAR = /\b(juice|salad|sushi|nail|coffee|espresso|smoothie|acai|açaí|taco|oyster|snack|candy|protein|blow ?dry|dry|wax|oxygen|granola|brow|lash)\s+bar\b/i

// Places whose name hides it ("Hangar 7 Social House" = "Wine bar and social house…").
// Narrow phrases only, so a restaurant that "serves beer and wine" is not caught.
const ALCOHOL_DESCRIPTION =
  /\b(wine bar|tasting room|taproom|tap room|brewery|brewpub|cocktail bar|cocktail lounge|saloon|sports bar|dive bar|liquor store|distillery|winery)\b/i

export function isAlcoholBusiness(
  name: string,
  categorySlug: string | null | undefined,
  description?: string | null
): boolean {
  if (categorySlug === "wineries") return true
  if (description && ALCOHOL_DESCRIPTION.test(description)) return true
  if (!ALCOHOL_NAME.test(name)) return false
  // A lone "bar" match that is clearly food/beauty does not count.
  const stripped = name.replace(NOT_ALCOHOL_BAR, "")
  return ALCOHOL_NAME.test(stripped)
}

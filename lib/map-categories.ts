import {
  Wine,
  UtensilsCrossed,
  ShoppingBag,
  Heart,
  PartyPopper,
  Wrench,
  Car,
  MapPin,
  Home, HardHat, Building2 } from "lucide-react"
import type { LucideIcon } from "lucide-react"

export type CategoryId =
  | "homes"
  | "wineries"
  | "food-drink"
  | "retail"
  | "health-beauty"
  | "entertainment"
  | "services"
  | "auto"
  | "other"
  | "construction"
  | "real-estate"

export interface Category {
  id: CategoryId
  /** English name — kept for internal matching/logging only. Render with `labelKey`. */
  name: string
  /** next-intl key inside the `mapUi` namespace, e.g. `categories.wineries`. */
  labelKey: string
  color: string
  icon: LucideIcon
  emoji: string
}

export const CATEGORIES: Category[] = [
  {
    // Real-estate listings posted by agents (lib/football-style data: property_listings).
    // Brand green for every home, sale or rent; the popup carries the RENT tag.
    id: "homes",
    name: "Homes",
    labelKey: "categories.homes",
    color: "#0B992F",
    icon: Home,
    emoji: "🏡",
  },
  {
    id: "wineries",
    name: "Wine & Wineries",
    labelKey: "categories.wineries",
    color: "#DC2626",
    icon: Wine,
    emoji: "🍷",
  },
  {
    id: "food-drink",
    name: "Food & Drink",
    labelKey: "categories.food-drink",
    color: "#EA580C",
    icon: UtensilsCrossed,
    emoji: "🍽️",
  },
  {
    id: "retail",
    name: "Shopping & Retail",
    labelKey: "categories.retail",
    color: "#3B82F6",
    icon: ShoppingBag,
    emoji: "🛍️",
  },
  {
    id: "health-beauty",
    name: "Health & Beauty",
    labelKey: "categories.health-beauty",
    color: "#EC4899",
    icon: Heart,
    emoji: "💆",
  },
  {
    id: "entertainment",
    name: "Entertainment",
    labelKey: "categories.entertainment",
    color: "#8B5CF6",
    icon: PartyPopper,
    emoji: "🎉",
  },
  {
    id: "services",
    name: "Services",
    labelKey: "categories.services",
    color: "#64748B",
    icon: Wrench,
    emoji: "🔧",
  },
  {
    id: "auto",
    name: "Auto",
    labelKey: "categories.auto",
    color: "#1E40AF",
    icon: Car,
    emoji: "🚗",
  },
  {
    id: "construction",
    name: "Construction",
    labelKey: "categories.construction",
    color: "#B45309",
    icon: HardHat,
    emoji: "🏗️",
  },
  {
    id: "real-estate",
    name: "Real Estate",
    labelKey: "categories.real-estate",
    color: "#D97706",
    icon: Building2,
    emoji: "🏠",
  },
  {
    id: "other",
    name: "Other",
    labelKey: "categories.other",
    color: "#6B7280",
    icon: MapPin,
    emoji: "📍",
  },
]

export const CATEGORY_MAP = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c])
) as Record<CategoryId, Category>

/**
 * Order for chip bars and grouped lists. Same set as CATEGORIES, but alcohol
 * (Wine & Wineries) goes last: still browsable, never featured first.
 */
export const CATEGORY_DISPLAY_ORDER: Category[] = [
  ...CATEGORIES.filter((c) => c.id !== "wineries"),
  ...CATEGORIES.filter((c) => c.id === "wineries"),
]

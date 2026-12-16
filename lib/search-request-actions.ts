"use server"

import { and, desc, eq, sql } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { auth } from "@/auth"
import { db } from "@/db/client"
import { searchRequests } from "@/db/schema"

async function requireAdmin() {
  const session = await auth()
  if ((session?.user as { role?: string } | undefined)?.role !== "admin") throw new Error("admin only")
}

export interface SearchRequestGroup {
  key: string
  count: number
  lastAt: Date
  contacts: string[]
  locales: string[]
}

/**
 * Open "Ask Lompoc" requests, one group per lowercased query, most-asked first.
 * Grouped in SQL and capped, so the page costs the same at 10× the volume;
 * the totals say how much is behind the cap.
 */
export async function listOpenSearchRequests(limit = 100) {
  await requireAdmin()
  const key = sql<string>`lower(${searchRequests.query})`
  const open = eq(searchRequests.status, "open")
  const [rows, [totals]] = await Promise.all([
    db
      .select({
        key,
        count: sql<number>`count(*)::int`,
        lastAt: sql<string | Date>`max(${searchRequests.createdAt})`,
        contacts: sql<string | null>`string_agg(distinct ${searchRequests.contact}, chr(10))`,
        locales: sql<string | null>`string_agg(distinct ${searchRequests.locale}, ',')`,
      })
      .from(searchRequests)
      .where(open)
      .groupBy(key)
      .orderBy(desc(sql`count(*)`), desc(sql`max(${searchRequests.createdAt})`))
      .limit(limit),
    db
      .select({
        asks: sql<number>`count(*)::int`,
        groups: sql<number>`count(distinct lower(${searchRequests.query}))::int`,
        withContact: sql<number>`count(${searchRequests.contact})::int`,
      })
      .from(searchRequests)
      .where(open),
  ])
  const groups: SearchRequestGroup[] = rows.map((r) => ({
    key: r.key,
    count: r.count,
    lastAt: new Date(r.lastAt),
    contacts: r.contacts ? r.contacts.split("\n").filter(Boolean) : [],
    locales: r.locales ? r.locales.split(",").filter(Boolean) : [],
  }))
  return {
    groups,
    totals: { asks: totals?.asks ?? 0, groups: totals?.groups ?? 0, withContact: totals?.withContact ?? 0 },
  }
}

/** How many asks are still open — the admin overview tile. */
export async function countOpenSearchRequests(): Promise<number> {
  await requireAdmin()
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(searchRequests)
    .where(eq(searchRequests.status, "open"))
  return row?.n ?? 0
}

/** Close every open ask for one query as answered or dismissed (form action on the admin page). */
export async function setSearchRequestStatusAction(formData: FormData): Promise<void> {
  await requireAdmin()
  const key = String(formData.get("key") ?? "").trim().toLowerCase()
  const status = String(formData.get("status") ?? "")
  if (!key || key.length > 120 || (status !== "answered" && status !== "dismissed")) return
  await db
    .update(searchRequests)
    .set({ status })
    .where(and(eq(searchRequests.status, "open"), sql`lower(${searchRequests.query}) = ${key}`))
  revalidatePath("/admin/requests")
  revalidatePath("/admin")
}

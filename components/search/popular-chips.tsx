"use client"

import { Search } from "lucide-react"
import { Link } from "@/i18n/navigation"
import { CHIP_IN, CHIP_PRESS, pushRecent, trackPick } from "@/lib/search/client"

/**
 * "Popular this week" under the homepage search box. Rendered on the server
 * with the page (the words are in the HTML), so nothing has to be focused or
 * fetched. A tap runs that search exactly like typing it would.
 */
export function PopularChips({ label, queries, baseDelay = 0 }: { label: string; queries: string[]; baseDelay?: number }) {
  if (queries.length === 0) return null
  return (
    <div className="mt-4" data-search-suggest="popular">
      <p
        className={`mb-2 text-[11px] font-semibold uppercase tracking-wider text-white/70 ${CHIP_IN}`}
        style={{ animationDelay: `${baseDelay}ms` }}
      >
        {label}
      </p>
      <ul className="flex flex-wrap items-center justify-center gap-2">
        {queries.map((q, i) => (
          <li key={q} className={CHIP_IN} style={{ animationDelay: `${baseDelay + 60 + i * 45}ms` }}>
            <Link
              href={`/search?q=${encodeURIComponent(q)}`}
              onClick={() => { pushRecent(q); trackPick(q, "query", `/search?q=${q}`) }}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3.5 py-1.5 text-sm font-semibold text-white backdrop-blur-sm hover:bg-white/30 ${CHIP_PRESS}`}
            >
              <Search className="h-3.5 w-3.5 opacity-70" aria-hidden />
              {q}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

import { format } from "date-fns"
import { MessageCircleQuestion } from "lucide-react"
import { listOpenSearchRequests, setSearchRequestStatusAction } from "@/lib/search-request-actions"

export const dynamic = "force-dynamic"

const CAP = 100

/**
 * "Can't find it? Ask Lompoc" — what neighbors searched for, did not find, and asked us
 * to add. One card per query (same words, any capitalization), most-asked first.
 * Answered = it is on the site now. Dismissed = not something we will list.
 */
export default async function AdminRequestsPage() {
  const { groups, totals } = await listOpenSearchRequests(CAP)

  return (
    <main className="container mx-auto max-w-5xl space-y-6 px-4 py-8">
      <header>
        <h1 className="flex items-center gap-2 font-display text-3xl font-bold">
          <MessageCircleQuestion className="h-7 w-7 text-primary" /> Requests
        </h1>
        <p className="text-muted-foreground">
          What people searched for, could not find, and asked us to add. {totals.asks} open{" "}
          {totals.asks === 1 ? "ask" : "asks"} · {totals.groups} different {totals.groups === 1 ? "search" : "searches"} ·{" "}
          {totals.withContact} left an email.
        </p>
        {totals.groups > groups.length && (
          <p className="mt-1 text-xs text-muted-foreground">
            Showing the {groups.length} most-asked. Close some and the next ones appear.
          </p>
        )}
      </header>

      {groups.length === 0 ? (
        <p className="rounded-2xl border bg-card p-8 text-center text-muted-foreground">
          No open requests. Everything people asked for is handled.
        </p>
      ) : (
        <ul className="space-y-3">
          {groups.map((g) => (
            <li key={g.key} className="rounded-2xl border bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-words text-base font-semibold">{g.key}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    <span className="mr-2 rounded-full bg-primary/10 px-2 py-0.5 font-semibold text-primary">
                      {g.count} {g.count === 1 ? "ask" : "asks"}
                    </span>
                    last {format(g.lastAt, "MMM d, yyyy h:mma")}
                    {g.locales.length > 0 && ` · ${g.locales.join(", ")}`}
                    {" · "}
                    <a
                      href={`/en/search?q=${encodeURIComponent(g.key)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary underline-offset-4 hover:underline"
                    >
                      see the search
                    </a>
                  </p>
                </div>
                <form action={setSearchRequestStatusAction} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="key" value={g.key} />
                  <button
                    type="submit"
                    name="status"
                    value="answered"
                    className="h-9 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90"
                  >
                    Answered
                  </button>
                  <button
                    type="submit"
                    name="status"
                    value="dismissed"
                    className="h-9 rounded-full border border-border px-4 text-xs font-semibold transition hover:bg-accent"
                  >
                    Dismiss
                  </button>
                </form>
              </div>
              {g.contacts.length > 0 && (
                <div className="mt-3 border-t pt-3 text-xs">
                  <p className="mb-1 font-semibold text-muted-foreground">Wants to hear back</p>
                  <ul className="flex flex-wrap gap-x-4 gap-y-1">
                    {g.contacts.map((c) => (
                      <li key={c} className="break-all">
                        <a href={`mailto:${c}`} className="text-primary underline-offset-4 hover:underline">
                          {c}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}

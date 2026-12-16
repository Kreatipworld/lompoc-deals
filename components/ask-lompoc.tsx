"use client"

import { useEffect, useRef, useState } from "react"
import { useLocale, useTranslations } from "next-intl"
import { Check, MessageCircleQuestion } from "lucide-react"

/**
 * "Can't find it? Ask Lompoc" — a search had no answer, so the person leaves the
 * request in ONE tap (the query is the whole request). After that an optional email
 * field appears for anyone who wants to hear back. Posts to /api/search-requests;
 * requests show up in admin → Requests.
 *
 * Self-contained (needs only the next-intl provider), so it can sit on the search
 * results page or inside the instant search box.
 *   variant "prominent" — tinted brand card, for zero results
 *   variant "quiet"     — plain card, for "only a few results"
 */
type Phase = "idle" | "sending" | "sent" | "failed"
type EmailPhase = "idle" | "sending" | "saved" | "failed"

export function AskLompoc({
  query,
  variant = "prominent",
  className = "",
}: {
  query: string
  variant?: "prominent" | "quiet"
  className?: string
}) {
  const t = useTranslations("askLompoc")
  const locale = useLocale()
  const q = query.replace(/\s+/g, " ").trim().slice(0, 120)

  const [phase, setPhase] = useState<Phase>("idle")
  const [emailPhase, setEmailPhase] = useState<EmailPhase>("idle")
  const [email, setEmail] = useState("")
  const [note, setNote] = useState<string | null>(null)
  const honeypot = useRef<HTMLInputElement>(null)

  // A different query is a different request: start over (the instant search box retypes).
  useEffect(() => {
    setPhase("idle")
    setEmailPhase("idle")
    setNote(null)
  }, [q])

  if (q.length < 2) return null

  async function post(contact?: string): Promise<"ok" | "bad_email" | "too_many" | "error"> {
    try {
      const res = await fetch("/api/search-requests", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query: q, locale, contact, website: honeypot.current?.value || undefined }),
      })
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string }
      if (res.ok && data.ok) return "ok"
      if (data.error === "bad_email") return "bad_email"
      if (res.status === 429) return "too_many"
      return "error"
    } catch {
      return "error"
    }
  }

  async function ask() {
    if (phase === "sending") return
    setPhase("sending")
    setNote(null)
    const result = await post()
    if (result === "ok") {
      setPhase("sent")
    } else {
      setPhase("failed")
      setNote(result === "too_many" ? t("tooMany") : t("error"))
    }
  }

  async function saveEmail(e: React.FormEvent) {
    e.preventDefault()
    const value = email.trim()
    if (!value || emailPhase === "sending") return
    setEmailPhase("sending")
    setNote(null)
    const result = await post(value)
    if (result === "ok") {
      setEmailPhase("saved")
    } else {
      setEmailPhase("failed")
      setNote(result === "bad_email" ? t("badEmail") : result === "too_many" ? t("tooMany") : t("error"))
    }
  }

  const prominent = variant === "prominent"
  const done = phase === "sent"

  return (
    <div
      data-ask-lompoc={phase}
      className={`rounded-2xl border p-4 sm:p-5 ${
        prominent ? "border-primary/30 bg-primary/5" : "bg-card"
      } ${className}`}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full ${
            done ? "bg-success/15 text-success" : "bg-primary/10 text-primary"
          }`}
        >
          {done ? <Check className="h-5 w-5" /> : <MessageCircleQuestion className="h-5 w-5" />}
        </span>

        <div className="min-w-0 flex-1" aria-live="polite">
          {done ? (
            <>
              <p className={`font-display font-semibold tracking-tight ${prominent ? "text-lg" : "text-base"}`}>
                {t("sentTitle")}
              </p>
              <p className="mt-1 break-words text-sm text-muted-foreground">{t("sentBody", { query: q })}</p>

              {emailPhase === "saved" ? (
                <p className="mt-3 text-sm font-medium text-success">{t("emailSaved")}</p>
              ) : (
                <form onSubmit={saveEmail} className="mt-3" noValidate>
                  <label htmlFor="ask-lompoc-email" className="block text-xs font-medium text-muted-foreground">
                    {t("emailLabel")}
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      id="ask-lompoc-email"
                      type="email"
                      name="email"
                      inputMode="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t("emailPlaceholder")}
                      maxLength={200}
                      className="h-11 min-w-0 flex-1 rounded-full border border-border bg-background px-4 text-base outline-none ring-primary/40 focus:ring-2 sm:text-sm"
                    />
                    <button
                      type="submit"
                      disabled={emailPhase === "sending" || email.trim() === ""}
                      className="inline-flex h-11 flex-shrink-0 items-center justify-center rounded-full border border-primary px-4 text-sm font-semibold text-primary transition hover:bg-primary/10 disabled:opacity-50"
                    >
                      {emailPhase === "sending" ? t("sending") : t("emailSend")}
                    </button>
                  </div>
                </form>
              )}
            </>
          ) : (
            <>
              <p className={`font-display font-semibold tracking-tight ${prominent ? "text-lg" : "text-base"}`}>
                {t("title")}
              </p>
              <p className="mt-1 break-words text-sm text-muted-foreground">{t("body", { query: q })}</p>
              <button
                type="button"
                onClick={ask}
                disabled={phase === "sending"}
                className={`mt-3 inline-flex h-11 w-full items-center justify-center rounded-full px-5 text-sm font-semibold transition disabled:opacity-60 sm:w-auto ${
                  prominent
                    ? "bg-primary text-primary-foreground hover:bg-primary/90"
                    : "border border-primary text-primary hover:bg-primary/10"
                }`}
              >
                {phase === "sending" ? t("sending") : t("button")}
              </button>
            </>
          )}

          {note && (
            <p role="alert" className="mt-2 text-xs text-destructive">
              {note}
            </p>
          )}
        </div>
      </div>

      {/* Honeypot: people never see or reach this; bots that fill it are dropped by the API. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input ref={honeypot} type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>
    </div>
  )
}

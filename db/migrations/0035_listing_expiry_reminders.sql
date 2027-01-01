-- "Your home listing expires in 7 days" reminders (cron/listing-expiry-reminders).
-- One row per (listing, expiry) the email went out for; the unique index is the
-- idempotency guard — the cron inserts the row BEFORE sending, ON CONFLICT DO NOTHING,
-- so a retried or overlapping run can never mail the same expiry twice. Renewing a
-- listing moves expires_at, so the next cycle gets its own row.
-- Additive only. NOT applied yet — apply by hand to Neon (like 0024–0034) before
-- setting LISTING_EXPIRY_REMINDERS=on.

CREATE TABLE IF NOT EXISTS "listing_expiry_reminders" (
  "id" serial PRIMARY KEY,
  "listing_id" integer NOT NULL REFERENCES "property_listings"("id") ON DELETE CASCADE,
  "expires_at" timestamp with time zone NOT NULL,
  "email" varchar(320) NOT NULL,
  "locale" varchar(5) NOT NULL DEFAULT 'en',
  "resend_id" varchar(100),
  "sent_at" timestamp with time zone NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS "listing_expiry_reminders_listing_expiry_uniq"
  ON "listing_expiry_reminders" ("listing_id", "expires_at");

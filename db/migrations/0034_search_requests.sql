-- "Can't find it? Ask Lompoc" — what people searched for and the directory had no answer to.
-- One row per ask (deduped per visitor + query for 24h in the API). ip_hash is sha256(ip + AUTH_SECRET);
-- the raw IP is never stored. status: 'open' | 'answered' | 'dismissed' (admin → Requests).
-- Additive only. Applied by hand to Neon (like 0024–0032).

CREATE TABLE IF NOT EXISTS "search_requests" (
  "id" serial PRIMARY KEY,
  "query" text NOT NULL,
  "locale" text NOT NULL DEFAULT 'en',
  "contact" text,
  "session_id" varchar(36),
  "ip_hash" varchar(64),
  "status" text NOT NULL DEFAULT 'open',
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "search_requests_status_created_idx" ON "search_requests" ("status", "created_at");

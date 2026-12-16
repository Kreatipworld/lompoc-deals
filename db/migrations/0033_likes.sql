-- One-tap likes on businesses and deals, no account needed (device-based).
-- Additive only. Applied by hand to Neon (like 0024–0032).

CREATE TABLE IF NOT EXISTS "likes" (
  "id" serial PRIMARY KEY,
  "target_type" text NOT NULL,
  "target_id" integer NOT NULL,
  "device_id" varchar(36) NOT NULL,
  "ip_hash" varchar(64),
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS "likes_target_device_idx" ON "likes" ("target_type", "target_id", "device_id");
CREATE INDEX IF NOT EXISTS "likes_target_created_idx" ON "likes" ("target_type", "target_id", "created_at");
CREATE INDEX IF NOT EXISTS "likes_ip_created_idx" ON "likes" ("ip_hash", "created_at");

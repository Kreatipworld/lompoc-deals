// Eddie's Grill (biz 55, paying member) Thanksgiving Day free turkey sandwich giveaway, from the owner's own flyer
// (Andres forwarded it Nov 24 2026). Facts only from the flyer. Creates the event + an announcement on the listing.
// Run: node --env-file=.env.local scripts/event-eddies-thanksgiving.mjs
import { readFileSync } from "node:fs"
import { put } from "@vercel/blob"
import { neon } from "@neondatabase/serverless"
const sql = neon(process.env.DATABASE_URL)
const [dup] = await sql`select id from events where business_id = 55 and title ilike '%turkey sandwich%'`
if (dup) { console.log("already there", dup.id); process.exit(0) }
const img = (await put("events/eddies-grill-thanksgiving-2026.jpg", readFileSync("content/social/posts/2026-11-24-eddies-thanksgiving/flyer.jpg"), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url
const desc = "Eddie's Grill is giving away 1,000 free turkey sandwiches on Thanksgiving Day, Thursday, November 26, from 9 AM to 1 PM at 1325 N H St. One sandwich per person, you must be there in person, while supplies last. A gift from Eddie's family to the Lompoc community."
const descEs = "Eddie's Grill regala 1,000 sándwiches de pavo el Día de Acción de Gracias, jueves 26 de noviembre, de 9 AM a 1 PM en 1325 N H St. Un sándwich por persona, hay que estar presente, hasta agotar existencias. Un regalo de la familia de Eddie's para la comunidad de Lompoc."
const [e] = await sql`insert into events (category, starts_at, ends_at, business_id, status, source, title, description, location, image_url, title_es, description_es)
  values ('food', '2026-11-26T17:00:00Z', '2026-11-26T21:00:00Z', 55, 'approved', 'business',
    'Free Turkey Sandwich Giveaway at Eddie''s Grill', ${desc},
    'Eddie''s Grill, 1325 N H St, Lompoc, CA 93436', ${img},
    'Sándwiches de pavo gratis en Eddie''s Grill', ${descEs})
  returning id`
const [d] = await sql`insert into deals (business_id, type, title, description, terms, image_url, starts_at, expires_at, title_es, description_es, terms_es)
  values (55, 'announcement', '1,000 free turkey sandwiches on Thanksgiving Day', ${desc},
    'One sandwich per person. Must be present. While supplies last. Thursday, Nov 26, 9 AM–1 PM.', ${img},
    now(), '2026-11-27T08:00:00Z',
    '1,000 sándwiches de pavo gratis el Día de Acción de Gracias', ${descEs},
    'Un sándwich por persona. Hay que estar presente. Hasta agotar existencias. Jueves 26 de nov, 9 AM–1 PM.')
  returning id`
console.log("event", e.id, "announcement", d.id, img)

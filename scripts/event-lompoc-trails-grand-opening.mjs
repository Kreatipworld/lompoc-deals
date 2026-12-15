// Lompoc Trails grand opening (Sat Dec 19 2026, 10 AM), from the host's flyer (Andres sent it Dec 15) +
// Noozhawk Dec 14 2026 (Supervisor Hartmann's office). Facts only, original copy.
// Run: node --env-file=.env.local scripts/event-lompoc-trails-grand-opening.mjs
import { readFileSync } from "node:fs"
import { put } from "@vercel/blob"
import { neon } from "@neondatabase/serverless"
const sql = neon(process.env.DATABASE_URL)
const [dup] = await sql`select id from events where title ilike '%lompoc trails%'`
if (dup) { console.log("already there", dup.id); process.exit(0) }
const img = (await put("events/lompoc-trails-grand-opening.jpg", readFileSync("content/social/events/lompoc-trails-grand-opening.jpg"), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url
const [e] = await sql`insert into events (category, starts_at, ends_at, status, source, title, description, location, image_url, title_es, description_es)
  values ('community', '2026-12-19T18:00:00Z', null, 'approved', 'organizer',
    'Lompoc Trails Grand Opening',
    'Ribbon cutting for the expanded Bodger Trail network in the hills above Lompoc: more than four new hiking and biking trails beyond the existing Bodger Trail to Lookout Point, with views over the Lompoc Valley. Seven years of work by the volunteer Lompoc Trails committee with Santa Barbara County Parks. Free. Meet at the Lompoc Trails parking lot at the base of Bodger Trail, top of South Z Street. More at lompoctrails.com.',
    'Lompoc Trails parking lot, top of South Z St, Lompoc, CA 93436', ${img},
    'Gran apertura de Lompoc Trails',
    'Corte de listón para la red ampliada de senderos de Bodger Trail en las colinas sobre Lompoc: más de cuatro senderos nuevos para caminar y andar en bici, además del Bodger Trail hasta Lookout Point, con vistas al valle de Lompoc. Siete años de trabajo del comité voluntario Lompoc Trails con los parques del condado de Santa Bárbara. Gratis. Punto de encuentro: estacionamiento de Lompoc Trails, al pie de Bodger Trail, al final de South Z Street. Más en lompoctrails.com.')
  returning id`
console.log("event", e.id, img)

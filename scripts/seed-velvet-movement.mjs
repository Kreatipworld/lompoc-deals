// One-off (Dec 5 2026): create Velvet Movement Dance & Cheer Academy (115 W Ocean Ave) from
// their website (velvetmovementacademy.com) + Google Places photos/hours. Andres asked to add it.
// Usage: node --env-file=.env.local scripts/seed-velvet-movement.mjs <dir with g0..g7.jpg + logo.png>
import { readFileSync } from "node:fs"
import { put } from "@vercel/blob"
import { neon } from "@neondatabase/serverless"
const dir = process.argv[2]
const slug = "velvet-movement-academy"
const sql = neon(process.env.DATABASE_URL)
const existing = await sql`select id from businesses where slug = ${slug}`
if (existing.length) { console.log("already exists:", existing[0].id); process.exit(0) }
const up = async (file, name, ct) => (await put(`biz-photos/${slug}/${name}`, readFileSync(`${dir}/${file}`), { access: "public", contentType: ct, addRandomSuffix: true })).url
const logo = await up("logo.png", "logo-square.png", "image/png")
// hero first: team on the navy wall; then cheer stunt, ballet barre, stunt, warm-up, poms, class, mirror
const order = [["g2.jpg","team-navy-wall"],["g5.jpg","cheer-stunt-chandelier"],["g1.jpg","ballet-barre"],["g0.jpg","cheer-stunt"],["g6.jpg","class-arms-up"],["g3.jpg","tiny-poms"],["g4.jpg","stretch-circle"],["g7.jpg","studio-mirror"]]
const photos = []
for (const [f, n] of order) photos.push(await up(f, `${n}.jpg`, "image/jpeg"))
const hours = { mon:{open:"17:00",close:"21:00"}, tue:{open:"16:00",close:"21:00"}, wed:{open:"16:00",close:"21:00"}, thu:{open:"16:00",close:"21:00"}, fri:{open:"16:00",close:"19:00"}, sat:{open:"09:00",close:"11:00"}, sun:null }
const about = "Velvet Movement Dance & Cheer Academy is a locally owned dance studio in Old Town Lompoc at 115 W Ocean Ave. Classes run from Tiny Movers (ages 1–4) through teen and adult levels: ballet and pointe prep, lyrical, jazz, tap, hip hop, cheer skills (tumbling and jumps) and a non-affiliated all-star cheer team by tryout.\n\nThe studio's company dancers perform in a yearly recital showcase at the Lompoc Civic Auditorium, and private lessons are available by appointment. Email velvetmovement805@gmail.com for pricing, class placement and registration."
const about_es = "Velvet Movement Dance & Cheer Academy es un estudio de baile local en el centro antiguo de Lompoc, en 115 W Ocean Ave. Hay clases desde Tiny Movers (1 a 4 años) hasta niveles para adolescentes y adultos: ballet y preparación para puntas, lírico, jazz, tap, hip hop, habilidades de porrismo (acrobacias y saltos) y un equipo all-star de porras no afiliado, por audición.\n\nLas bailarinas de la compañía se presentan cada año en un recital en el Lompoc Civic Auditorium, y hay clases privadas con cita. Escribe a velvetmovement805@gmail.com para precios, nivel de clase e inscripción."
const [row] = await sql`insert into businesses
  (owner_user_id, name, slug, description, description_es, category_id, address, lat, lng, phone, website, email, email_source,
   instagram_url, facebook_url, google_business_url, google_place_id, logo_url, cover_url, photos_json, hours_json, hours_source, hours_synced_at,
   status, about, about_source, about_es, seo_descriptor, seo_descriptor_es)
values (16, 'Velvet Movement Dance & Cheer Academy', ${slug},
  'Dance and cheer studio in Old Town Lompoc: ballet, lyrical, jazz, tap, hip hop and cheer classes for ages 1 to adult, plus an all-star cheer team.',
  'Estudio de baile y porras en el centro de Lompoc: ballet, lírico, jazz, tap, hip hop y porrismo desde 1 año hasta adultos, más un equipo all-star.',
  4, '115 W Ocean Ave, Lompoc, CA 93436', 34.6393318, -120.4586934, null, 'https://www.velvetmovementacademy.com', 'velvetmovement805@gmail.com', 'website',
  'https://www.instagram.com/velvetmovement/', 'https://www.facebook.com/profile.php?id=61569056338351', 'https://maps.google.com/?cid=15221459424052298432', 'ChIJa-wRZ8Af7IARwMKoDbN8PdM',
  ${logo}, ${photos[0]}, ${JSON.stringify(photos)}::jsonb, ${JSON.stringify(hours)}::jsonb, 'google', now(),
  'approved', ${about}, 'website', ${about_es}, 'Dance & Cheer Studio, Lompoc', 'Estudio de Baile y Porras en Lompoc')
returning id, slug`
console.log("created", row)

// JAC Heating and Air Conditioning (Jan 1 2027) — service-area HVAC, Lompoc (CSLB business address 93436).
// Sources: their own site jacheatingandairconditioning.com (services, phone, email, logo, job photos
// from their /portfolio gallery) + CSLB license record (name/city match only; no number in the copy).
// Run: node --env-file=.env.local scripts/seed-jac-heating.mjs <dir with logo-square.png + photo-1..8.jpg>
import { readFileSync } from "node:fs"
import { put } from "@vercel/blob"
import { neon } from "@neondatabase/serverless"
const dir = process.argv[2]
const sql = neon(process.env.DATABASE_URL)
const SLUG = "jac-heating-air-conditioning"
const ex = await sql`select id from businesses where slug = ${SLUG}`
if (ex.length) { console.log("exists", ex[0].id); process.exit(0) }
const up = async (n, type) => (await put(`biz-photos/${SLUG}/${n}`, readFileSync(`${dir}/${n}`), { access: "public", contentType: type, addRandomSuffix: true })).url
const logo = await up("logo-square.png", "image/png")
const photos = []
for (let i = 1; i <= 8; i++) photos.push(await up(`photo-${i}.jpg`, "image/jpeg"))
const cover = photos[0]

const about = `JAC Heating and Air Conditioning is a licensed California HVAC contractor (C-20) based in Lompoc, working on homes and businesses across the Central Coast. As a service-area business, they come to you; there is no storefront.

They install new heating and cooling systems and replacements, including adding AC or swapping out a furnace, and troubleshoot and repair heaters and air conditioners. They also do seasonal maintenance inspections and repair-or-replace consultations. Their project gallery shows ductless mini-splits, rooftop package units, attic furnaces and commercial equipment. Emergency service is available 24 hours a day by phone.`

const about_es = `JAC Heating and Air Conditioning es un contratista de HVAC con licencia de California (C-20) con base en Lompoc, que trabaja en casas y negocios de la Costa Central. Es un negocio de área de servicio: ellos van a tu casa o local; no tienen tienda.

Instalan sistemas nuevos de calefacción y aire acondicionado y reemplazos, como agregar aire acondicionado o cambiar un calentador, y diagnostican y reparan calentadores y aires acondicionados. También hacen inspecciones de mantenimiento de temporada y asesorías para decidir entre reparar o reemplazar. Su galería de proyectos muestra minisplits sin ductos, unidades en techo, calentadores en ático y equipo comercial. Tienen servicio de emergencia las 24 horas por teléfono.`

const [row] = await sql`insert into businesses
 (owner_user_id, name, slug, description, description_es, category_id, phone, email, emails_json, email_source, website,
  logo_url, cover_url, photos_json, status, about, about_source, about_es, seo_descriptor, seo_descriptor_es)
values (16, 'JAC Heating & Air Conditioning', ${SLUG},
 'Lompoc HVAC contractor: heating and AC installation, repairs, seasonal maintenance and 24/7 emergency service for homes and businesses.',
 'Contratista de HVAC en Lompoc: instalación de calefacción y aire, reparaciones, mantenimiento y servicio de emergencia 24/7 para casas y negocios.',
 3, '(805) 757-9135', 'jacheatingandairconditioning@gmail.com', ${JSON.stringify(["jacheatingandairconditioning@gmail.com"])}::jsonb, 'website',
 'https://www.jacheatingandairconditioning.com',
 ${logo}, ${cover}, ${JSON.stringify(photos)}::jsonb, 'approved', ${about}, 'website', ${about_es},
 'Heating & Air Conditioning', 'Calefacción y aire acondicionado')
returning id, slug`
console.log("created", row, { logo, cover, photos: photos.length })

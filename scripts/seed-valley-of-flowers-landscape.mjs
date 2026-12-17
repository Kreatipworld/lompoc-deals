import { readFileSync } from "node:fs"
import { put } from "@vercel/blob"
import { neon } from "@neondatabase/serverless"
const dir = process.argv[2]
const sql = neon(process.env.DATABASE_URL)
const SLUG = "valley-of-flowers-landscape-and-designs"
const ex = await sql`select id from businesses where slug = ${SLUG}`
if (ex.length) { console.log("exists", ex[0].id); process.exit(0) }
const up = async (n) => (await put(`biz-photos/${SLUG}/${n}`, readFileSync(`${dir}/${n}`), { access: "public", contentType: "image/png", addRandomSuffix: true })).url
const logo = await up("logo-square.png"), cover = await up("cover.png")
const [row] = await sql`insert into businesses
 (owner_user_id, name, slug, description, description_es, category_id, phone, logo_url, cover_url, photos_json, status, about, about_source, about_es, seo_descriptor, seo_descriptor_es)
values (16, 'Valley of Flowers Landscape and Designs', ${SLUG},
 'Lompoc landscaping company: year-round yard maintenance, landscape design and installation, irrigation, sod, artificial turf and hardscape. Licensed, insured and bonded.',
 'Empresa de jardinería en Lompoc: mantenimiento de jardines todo el año, diseño e instalación, riego, pasto en rollo, pasto artificial y hardscape. Con licencia, seguro y fianza.',
 17, '(805) 866-1183', ${logo}, ${cover}, ${JSON.stringify([cover])}::jsonb, 'approved',
 ${"Valley of Flowers Landscape and Designs is a Lompoc-based landscaping company, registered in California and holding an active state landscaping contractor license (C-27). They describe themselves as licensed, insured and bonded.\n\nThe work covers year-round maintenance, landscape design and installation, irrigation, sod and turf, artificial turf and hardscape. A service-area business: they come to your home or property."},
 'website',
 ${"Valley of Flowers Landscape and Designs es una empresa de jardinería con base en Lompoc, registrada en California y con licencia estatal activa de contratista de jardinería (C-27). Se describen como una empresa con licencia, seguro y fianza.\n\nEl trabajo incluye mantenimiento todo el año, diseño e instalación de jardines, riego, pasto en rollo, pasto artificial y hardscape. Es un negocio de área de servicio: van a tu casa o propiedad."},
 'Landscaping & Irrigation', 'Jardinería y riego')
returning id, slug`
console.log("created", row)

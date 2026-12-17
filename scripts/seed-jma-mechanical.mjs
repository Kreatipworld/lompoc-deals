import { readFileSync } from "node:fs"
import { put } from "@vercel/blob"
import { neon } from "@neondatabase/serverless"
const dir = process.argv[2]
const sql = neon(process.env.DATABASE_URL)
const SLUG = "jma-mechanical"
const ex = await sql`select id from businesses where slug = ${SLUG}`
if (ex.length) { console.log("exists", ex[0].id); process.exit(0) }
const up = async (n) => (await put(`biz-photos/${SLUG}/${n}`, readFileSync(`${dir}/${n}`), { access: "public", contentType: "image/png", addRandomSuffix: true })).url
const logo = await up("logo-square.png"), cover = await up("cover.png")
const [row] = await sql`insert into businesses
 (owner_user_id, name, slug, description, description_es, category_id, phone, email, email_source, website, logo_url, cover_url, photos_json, status, about, about_source, about_es, seo_descriptor, seo_descriptor_es)
values (16, 'JMA Mechanical', ${SLUG},
 'Lompoc HVAC contractor: heat pump and HVAC installation, service and maintenance, ductwork and controls for homes, light commercial and commercial buildings.',
 'Contratista de HVAC en Lompoc: instalación de bombas de calor y HVAC, servicio y mantenimiento, ductos y controles para casas, negocios pequeños y edificios comerciales.',
 3, '(805) 315-7210', 'jarciniega@jma-mechanical.com', 'website', 'https://www.jmamechanicalca.com', ${logo}, ${cover}, ${JSON.stringify([cover])}::jsonb, 'approved',
 ${"JMA Mechanical is an HVAC contractor based in Lompoc, holding an active California contractor license. They work on homes, light commercial spaces and commercial buildings across Santa Barbara, San Luis Obispo and Ventura counties.\n\nThe work covers heat pump and HVAC installation and replacement, diagnostics, repairs and seasonal maintenance, HVAC ductwork and sheet metal, and thermostat and equipment controls. A service-area business: they come to your home or property."},
 'website',
 ${"JMA Mechanical es un contratista de HVAC con base en Lompoc, con licencia de contratista de California activa. Trabajan en casas, locales comerciales pequeños y edificios comerciales en los condados de Santa Bárbara, San Luis Obispo y Ventura.\n\nEl trabajo incluye instalación y reemplazo de bombas de calor y HVAC, diagnóstico, reparaciones y mantenimiento de temporada, ductos y lámina para HVAC, y termostatos y controles de equipo. Es un negocio de área de servicio: van a tu casa o propiedad."},
 'Heating & Air Conditioning', 'Calefacción y aire acondicionado')
returning id, slug`
console.log("created", row)

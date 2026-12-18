// Story: the first La Purísima inside today's Lompoc (1787), the 1812 earthquake, the 1813 move and the CCC rebuild
// (companion to the Dec 16 2026 3D video). Facts + sources = content/social/video/out/mission-ruins-dec16/notes.txt.
// Graphics = the video's own frames (3D terrain and imagery © Mapbox © Maxar) + the brick-yard plate (AI, artist's impression).
// Draft: node --env-file=.env.local scripts/blog/lompoc-first-mission-ruins.mjs
// Publish (after the video is posted): REEL=<instagram reel url> PUBLISH=1 node --env-file=.env.local scripts/blog/lompoc-first-mission-ruins.mjs
import { readFileSync } from "node:fs"
import { put } from "@vercel/blob"
import { neon } from "@neondatabase/serverless"
const sql = neon(process.env.DATABASE_URL)
const SLUG = "lompoc-first-mission-ruins"
const DIR = "content/social/video/out/mission-ruins-dec16/web"
const COVER = "content/blog/covers/lompoc-first-mission-ruins.jpg"
const REEL = process.env.REEL || "https://www.instagram.com/lompoclocals/"
const publish = process.env.PUBLISH === "1"
if (publish && !process.env.REEL) throw new Error("set REEL to the posted reel url before publishing")
const [existing] = await sql`select id, image_url, content from blog_posts where slug = ${SLUG}`
const want = ["oldsite", "quake", "route", "today", "adobe", "wide"]
const urls = {}
for (const k of want) {
  const m = existing?.content?.match(new RegExp(`https://[^"]+/blog/first-mission-${k}-[^"]+\\.jpg`))
  urls[k] = m ? m[0] : (await put(`blog/first-mission-${k}.jpg`, readFileSync(`${DIR}/${k}.jpg`), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url
}
const imageUrl = existing?.image_url ?? (await put("blog/lompoc-first-mission-ruins-cover.jpg", readFileSync(COVER), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url
const fig = (k, cap) => `<figure><img src="${urls[k]}" alt="${cap.replace(/"/g, "&quot;")}" loading="lazy"><figcaption>${cap}</figcaption></figure>`
const VID = "Frame from our 3D video (terrain and imagery © Mapbox © Maxar)"
const VID_ES = "Cuadro de nuestro video 3D (terreno e imágenes © Mapbox © Maxar)"
const AI = "Artist's impression (illustration, Lompoc Locals), not a historical photograph"
const AI_ES = "Impresión artística (ilustración, Lompoc Locals), no es una fotografía histórica"
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`
const faqHtml = (title, qa) => `<h2>${title}</h2>` + qa.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join("")
const faqLd = (qa) => ({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: qa.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a.replace(/<[^>]+>/g, "") } })) })

const qa = [
  ["Where was the first La Purísima Mission?", "Inside today's Lompoc, at the south end of town near South F Street and East Locust Avenue. The site is California Historical Landmark No. 928, and the remaining ruins sit mostly between E and G Streets, in the block south of Locust."],
  ["When was La Purísima founded?", "On December 8, 1787, by Father Fermín de Lasuén. It was the 11th of California's 21 Spanish missions."],
  ["Why did La Purísima move?", "An earthquake on December 21, 1812, followed by heavy rain and flooding, wrecked the first mission. On April 23, 1813 it was re-established about four miles to the northeast, at La Cañada de los Berros, where it stands today."],
  ["Who rebuilt La Purísima Mission?", "The Civilian Conservation Corps, under the direction of the National Park Service, from 1934 to 1941. Crews made the adobe bricks and roof tiles by hand. The church, the cemetery walls and the 325-foot shops and quarters building alone took more than 140,000 adobe bricks."],
  ["When did the restored mission open?", "It was dedicated as a State Historical Monument on December 7, 1941. California State Parks calls it the most completely restored mission in California."],
]
const qaEs = [
  ["¿Dónde estuvo la primera Misión La Purísima?", "Dentro del Lompoc de hoy, en el sur del pueblo, cerca de South F Street y East Locust Avenue. El sitio es el Monumento Histórico de California No. 928, y las ruinas que quedan están sobre todo entre las calles E y G, en la cuadra al sur de Locust."],
  ["¿Cuándo se fundó La Purísima?", "El 8 de diciembre de 1787, por el padre Fermín de Lasuén. Fue la número 11 de las 21 misiones españolas de California."],
  ["¿Por qué se movió La Purísima?", "Un terremoto el 21 de diciembre de 1812, seguido de lluvias fuertes e inundaciones, destruyó la primera misión. El 23 de abril de 1813 se volvió a fundar a unas cuatro millas al noreste, en La Cañada de los Berros, donde está hoy."],
  ["¿Quién reconstruyó la Misión La Purísima?", "El Civilian Conservation Corps, bajo la dirección del Servicio de Parques Nacionales, de 1934 a 1941. Las cuadrillas hicieron a mano los adobes y las tejas. Solo la iglesia, los muros del cementerio y el edificio de talleres y viviendas de 325 pies llevaron más de 140,000 adobes."],
  ["¿Cuándo abrió la misión restaurada?", "Se dedicó como Monumento Histórico Estatal el 7 de diciembre de 1941. California State Parks la llama la misión más completamente restaurada de California."],
]

const content = `<p>There is a mission ruin inside Lompoc that most people drive right past. Before La Purísima stood in its canyon off Purisima Road, it stood in what is now the south end of town, near South F Street and East Locust Avenue. We flew both sites in 3D for a <a href="${REEL}" rel="nofollow">short video</a> this week; this is the longer version, with the dates and the sources.</p>
${fig("oldsite", "The first site, at the south end of today's Lompoc. " + VID)}

<h2>1787 · Founded right here</h2>
<p>Father Fermín de Lasuén founded Mission La Purísima Concepción on December 8, 1787, the 11th of California's 21 missions. It was built on the south side of the valley, on ground that is now a neighborhood of houses and side streets. The site is California Historical Landmark No. 928. The National Park Service places the remaining identifiable ruins around the old cloister, between E and G Streets in the block south of Locust Avenue, and a landmark plaque stands on South F Street.</p>

<h2>December 1812 · The earthquake</h2>
${fig("quake", "December 1812: the first mission comes down. " + VID)}
<p>On December 21, 1812, a major earthquake hit the mission, and the heavy rains and flooding that followed finished the job. (A few sources give December 8 or 12; we use the date California State Parks gives.) The adobe church and buildings were left in ruins.</p>

<h2>1813 · Across the river</h2>
${fig("route", "The move: from the first site, across the Santa Ynez River to La Cañada de los Berros. " + VID)}
<p>Rather than rebuild on the same ground, the padres moved the mission about four miles to the northeast, across the Santa Ynez River, to La Cañada de los Berros. It was officially re-established there on April 23, 1813, and that is the mission you can visit today. We told the story of the friar who led the move, Father Mariano Payeras, in <a href="/blog/five-people-who-made-lompoc">Five People Who Made Lompoc</a>.</p>

<h2>1934–1941 · Rebuilt by hand</h2>
${fig("adobe", "Adobe bricks drying in rows during the rebuild. " + AI)}
<p>After the mission era the second site fell into ruin too. In 1934 the Civilian Conservation Corps, under the direction of the National Park Service, began rebuilding it the way it was first built. Crews made the adobe bricks and roof tiles by hand, mostly from the soil dug out of the old foundations. The church, the cemetery walls and the 325-foot "shops and quarters" building alone took more than 140,000 adobe bricks, 54,000 roof tiles and 40,000 floor tiles.</p>
${fig("today", "La Purísima today, in its canyon off Purisima Road. " + VID)}

<h2>December 7, 1941 · The most complete mission in California</h2>
<p>The restored mission was dedicated as a State Historical Monument on December 7, 1941. Today La Purísima Mission State Historic Park is called the most completely restored mission in California, with ten of its original buildings rebuilt and furnished, including the church, the shops and quarters and the blacksmith shop. For a visitor's guide, see <a href="/blog/la-purisima-mission-lompoc">La Purísima Mission: Lompoc's Most Historic Landmark</a>; for the long arc, <a href="/blog/history-of-lompoc-california">The History of Lompoc, California</a>.</p>
${fig("wide", "The mission grounds at golden hour. " + VID)}

<h2>Builders then, builders now</h2>
<p>The video ended with three Lompoc businesses that still make things by hand, all members of Lompoc Locals: <a href="/biz/js-glass-co">J's Glass Co</a>, a glass company for homes and storefronts; <a href="/biz/the-morning-stop">The Morning Stop</a>, a breakfast and lunch spot on North V Street; and <a href="/biz/hangar-7-social-house">Hangar 7 Social House</a>, with wood-fired pizza downtown.</p>

${faqHtml("Quick answers", qa)}${ld(faqLd(qa))}

<div class="not-prose my-8 rounded-2xl border border-primary/20 bg-accent p-6">
<p class="text-lg font-bold text-accent-foreground">More Lompoc, every Monday</p>
<p class="mt-1 text-sm text-accent-foreground/85">One email a week with the events, the new places and the stories like this one. Free, no spam, unsubscribe anytime.</p>
<p class="mt-3"><a href="/subscribe?src=story-mission-ruins" class="inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground no-underline">Get the Monday email →</a></p>
</div>
<div class="sources"><p>Sources: <a href="https://www.parks.ca.gov/?page_id=24893" rel="nofollow">California State Parks, La Purísima Mission history</a> · <a href="https://www.parks.ca.gov/pages/712/files/111201.pdf" rel="nofollow">California State Parks, CCC at La Purísima</a> · <a href="https://ohp.parks.ca.gov/ListedResources/Detail/928" rel="nofollow">California Office of Historic Preservation, Landmark No. 928</a> · <a href="https://ohp.parks.ca.gov/ListedResources/Detail/340" rel="nofollow">Landmark No. 340</a> · <a href="https://www.nps.gov/nr/travel/ca/ca21.htm" rel="nofollow">National Park Service, La Purísima Mission</a> · <a href="https://livingnewdeal.org/projects/la-purisima-mission-state-historic-park-lompoc-ca/" rel="nofollow">The Living New Deal</a>. 3D terrain and imagery © Mapbox © Maxar. The brick-yard picture is an illustration, not a historical photograph.</p></div>`

const contentEs = `<p>Hay una ruina de misión dentro de Lompoc frente a la que casi todos pasan sin verla. Antes de que La Purísima estuviera en su cañada junto a Purisima Road, estuvo en lo que hoy es el sur del pueblo, cerca de South F Street y East Locust Avenue. Esta semana volamos los dos sitios en 3D para un <a href="${REEL}" rel="nofollow">video corto</a>; esta es la versión larga, con fechas y fuentes.</p>
${fig("oldsite", "El primer sitio, en el sur del Lompoc de hoy. " + VID_ES)}

<h2>1787 · Fundada justo aquí</h2>
<p>El padre Fermín de Lasuén fundó la Misión La Purísima Concepción el 8 de diciembre de 1787, la número 11 de las 21 misiones de California. Se construyó en el lado sur del valle, en un terreno que hoy es un barrio de casas y calles. El sitio es el Monumento Histórico de California No. 928. El Servicio de Parques Nacionales ubica las ruinas que quedan alrededor del antiguo claustro, entre las calles E y G en la cuadra al sur de Locust Avenue, y una placa del monumento está en South F Street.</p>

<h2>Diciembre de 1812 · El terremoto</h2>
${fig("quake", "Diciembre de 1812: cae la primera misión. " + VID_ES)}
<p>El 21 de diciembre de 1812 un terremoto fuerte golpeó la misión, y las lluvias e inundaciones que siguieron terminaron el trabajo. (Algunas fuentes dan el 8 o el 12 de diciembre; usamos la fecha de California State Parks.) La iglesia de adobe y los edificios quedaron en ruinas.</p>

<h2>1813 · Al otro lado del río</h2>
${fig("route", "El traslado: del primer sitio, cruzando el río Santa Ynez, a La Cañada de los Berros. " + VID_ES)}
<p>En vez de reconstruir en el mismo lugar, los padres movieron la misión unas cuatro millas al noreste, al otro lado del río Santa Ynez, a La Cañada de los Berros. Se volvió a fundar ahí oficialmente el 23 de abril de 1813, y esa es la misión que se visita hoy. Contamos la historia del fraile que encabezó el traslado, el padre Mariano Payeras, en <a href="/es/blog/five-people-who-made-lompoc">Cinco personas que hicieron Lompoc</a>.</p>

<h2>1934–1941 · Reconstruida a mano</h2>
${fig("adobe", "Adobes secándose en filas durante la reconstrucción. " + AI_ES)}
<p>Después de la época de las misiones, el segundo sitio también quedó en ruinas. En 1934 el Civilian Conservation Corps, bajo la dirección del Servicio de Parques Nacionales, empezó a reconstruirlo como se construyó la primera vez. Las cuadrillas hicieron a mano los adobes y las tejas, casi todo con la tierra que sacaron de los cimientos viejos. Solo la iglesia, los muros del cementerio y el edificio de talleres y viviendas de 325 pies llevaron más de 140,000 adobes, 54,000 tejas y 40,000 losetas de piso.</p>
${fig("today", "La Purísima hoy, en su cañada junto a Purisima Road. " + VID_ES)}

<h2>7 de diciembre de 1941 · La misión más completa de California</h2>
<p>La misión restaurada se dedicó como Monumento Histórico Estatal el 7 de diciembre de 1941. Hoy el Parque Histórico Estatal Misión La Purísima se considera la misión más completamente restaurada de California, con diez de sus edificios originales reconstruidos y amueblados, entre ellos la iglesia, los talleres y viviendas y la herrería. Para una guía de visita, lee <a href="/es/blog/la-purisima-mission-lompoc">La Misión La Purísima</a>; para el arco completo, <a href="/es/blog/history-of-lompoc-california">La historia de Lompoc, California</a>.</p>
${fig("wide", "Los terrenos de la misión a la hora dorada. " + VID_ES)}

<h2>Constructores de antes, constructores de hoy</h2>
<p>El video terminó con tres negocios de Lompoc que todavía hacen las cosas a mano, todos miembros de Lompoc Locals: <a href="/es/biz/js-glass-co">J's Glass Co</a>, vidriería para casas y locales; <a href="/es/biz/the-morning-stop">The Morning Stop</a>, desayunos y almuerzos en North V Street; y <a href="/es/biz/hangar-7-social-house">Hangar 7 Social House</a>, con pizza al horno de leña en el centro.</p>

${faqHtml("Respuestas rápidas", qaEs)}${ld(faqLd(qaEs))}

<div class="not-prose my-8 rounded-2xl border border-primary/20 bg-accent p-6">
<p class="text-lg font-bold text-accent-foreground">Más Lompoc, cada lunes</p>
<p class="mt-1 text-sm text-accent-foreground/85">Un correo por semana con los eventos, los lugares nuevos y historias como esta. Gratis, sin spam, cancela cuando quieras.</p>
<p class="mt-3"><a href="/es/subscribe?src=story-mission-ruins" class="inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground no-underline">Quiero el correo del lunes →</a></p>
</div>
<div class="sources"><p>Fuentes: <a href="https://www.parks.ca.gov/?page_id=24893" rel="nofollow">California State Parks, historia de La Purísima</a> · <a href="https://www.parks.ca.gov/pages/712/files/111201.pdf" rel="nofollow">California State Parks, el CCC en La Purísima</a> · <a href="https://ohp.parks.ca.gov/ListedResources/Detail/928" rel="nofollow">Oficina de Preservación Histórica de California, Monumento No. 928</a> · <a href="https://ohp.parks.ca.gov/ListedResources/Detail/340" rel="nofollow">Monumento No. 340</a> · <a href="https://www.nps.gov/nr/travel/ca/ca21.htm" rel="nofollow">Servicio de Parques Nacionales, Misión La Purísima</a> · <a href="https://livingnewdeal.org/projects/la-purisima-mission-state-historic-park-lompoc-ca/" rel="nofollow">The Living New Deal</a>. Terreno e imágenes 3D © Mapbox © Maxar. La imagen de los adobes es una ilustración, no una fotografía histórica.</p></div>`

const row = {
  title: "The Mission You Drive Past: La Purísima's First Site Inside Lompoc",
  excerpt: "La Purísima was founded in 1787 at the south end of today's Lompoc. An earthquake brought it down in December 1812, it moved across the river in 1813, and Depression-era crews rebuilt it by hand. Dates, sites and sources.",
  titleEs: "La misión frente a la que pasas: el primer sitio de La Purísima dentro de Lompoc",
  excerptEs: "La Purísima se fundó en 1787 en el sur del Lompoc de hoy. Un terremoto la derribó en diciembre de 1812, se movió al otro lado del río en 1813 y cuadrillas de la Gran Depresión la reconstruyeron a mano. Fechas, sitios y fuentes.",
  meta: "La Purísima's first site is inside Lompoc, near S F St & E Locust Ave (Landmark No. 928): founded 1787, wrecked by the Dec 1812 earthquake, moved in 1813, rebuilt by the CCC 1934–1941 with 140,000+ adobe bricks.",
  metaEs: "El primer sitio de La Purísima está dentro de Lompoc, cerca de S F St y E Locust Ave (Monumento No. 928): fundada en 1787, derribada por el terremoto de 1812, trasladada en 1813 y reconstruida por el CCC de 1934 a 1941.",
}
const tags = ["history", "la purisima", "mission", "landmarks", "ccc", "video", "topic:history"]
const sources = [
  { name: "California State Parks: La Purísima Mission history", url: "https://www.parks.ca.gov/?page_id=24893", kind: "primary" },
  { name: "California State Parks: the CCC at La Purísima", url: "https://www.parks.ca.gov/pages/712/files/111201.pdf", kind: "primary" },
  { name: "CA Office of Historic Preservation: Landmark No. 928", url: "https://ohp.parks.ca.gov/ListedResources/Detail/928", kind: "primary" },
  { name: "CA Office of Historic Preservation: Landmark No. 340", url: "https://ohp.parks.ca.gov/ListedResources/Detail/340", kind: "primary" },
  { name: "National Park Service: La Purísima Mission", url: "https://www.nps.gov/nr/travel/ca/ca21.htm", kind: "primary" },
  { name: "The Living New Deal: La Purísima reconstruction", url: "https://livingnewdeal.org/projects/la-purisima-mission-state-historic-park-lompoc-ca/", kind: "outlet" },
]
if (existing) {
  await sql`update blog_posts set title=${row.title}, excerpt=${row.excerpt}, content=${content}, title_es=${row.titleEs}, excerpt_es=${row.excerptEs},
    content_es=${contentEs}, meta_description=${row.meta}, meta_description_es=${row.metaEs}, tags=${JSON.stringify(tags)}::jsonb, sources=${JSON.stringify(sources)}::jsonb, image_url=${imageUrl},
    status=${publish ? "published" : "draft"}, published_at=${publish ? new Date() : null}, updated_at=now() where id=${existing.id}`
  console.log("updated", existing.id, publish ? "PUBLISHED" : "draft")
} else {
  const [r] = await sql`insert into blog_posts (slug, title, excerpt, content, image_url, category, tags, sources, status, published_at, author_name, meta_description, title_es, excerpt_es, content_es, meta_description_es)
    values (${SLUG}, ${row.title}, ${row.excerpt}, ${content}, ${imageUrl}, 'local-history', ${JSON.stringify(tags)}::jsonb, ${JSON.stringify(sources)}::jsonb, ${publish ? "published" : "draft"},
      ${publish ? new Date() : null}, 'Lompoc Locals Team', ${row.meta}, ${row.titleEs}, ${row.excerptEs}, ${contentEs}, ${row.metaEs}) returning id`
  console.log("inserted", r.id, publish ? "PUBLISHED" : "draft", imageUrl)
}

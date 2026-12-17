// Story: the white hills south of Lompoc are diatomite, the fossil shells of microscopic algae from an ancient sea
// (Learning from Lompoc #4, companion to the Dec 17 2026 3D video). Facts + sources = content/social/video/out/diatomite-dec17/notes.txt.
// Graphics = the video's own frames (3D terrain and imagery © Mapbox © Maxar) + our own diatom and filter illustrations.
// Draft: node --env-file=.env.local scripts/blog/diatomite-hills-fossils.mjs
// Publish (after the video is posted): REEL=<instagram reel url> PUBLISH=1 node --env-file=.env.local scripts/blog/diatomite-hills-fossils.mjs
import { readFileSync } from "node:fs"
import { put } from "@vercel/blob"
import { neon } from "@neondatabase/serverless"
const sql = neon(process.env.DATABASE_URL)
const SLUG = "diatomite-hills-fossils"
const DIR = "content/social/video/out/diatomite-dec17/web"
const COVER = "content/blog/covers/diatomite-hills-fossils.jpg"
const REEL = process.env.REEL || "https://www.instagram.com/lompoclocals/"
const publish = process.env.PUBLISH === "1"
if (publish && !process.env.REEL) throw new Error("set REEL to the posted reel url before publishing")
const [existing] = await sql`select id, image_url, content from blog_posts where slug = ${SLUG}`
const want = ["hills", "diatoms", "sea", "wide", "cuts", "filter"]
const urls = {}
for (const k of want) {
  const m = existing?.content?.match(new RegExp(`https://[^"]+/blog/diatomite-${k}-[^"]+\\.jpg`))
  urls[k] = m ? m[0] : (await put(`blog/diatomite-${k}.jpg`, readFileSync(`${DIR}/${k}.jpg`), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url
}
const imageUrl = existing?.image_url ?? (await put("blog/diatomite-hills-fossils-cover.jpg", readFileSync(COVER), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url
const fig = (k, cap) => `<figure><img src="${urls[k]}" alt="${cap.replace(/"/g, "&quot;")}" loading="lazy"><figcaption>${cap}</figcaption></figure>`
const VID = "Frame from our 3D video (terrain and imagery © Mapbox © Maxar)"
const VID_ES = "Cuadro de nuestro video 3D (terreno e imágenes © Mapbox © Maxar)"
const ILL = "Illustration by Lompoc Locals, not to scale"
const ILL_ES = "Ilustración de Lompoc Locals, sin escala"
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`
const faqHtml = (title, qa) => `<h2>${title}</h2>` + qa.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join("")
const faqLd = (qa) => ({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: qa.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a.replace(/<[^>]+>/g, "") } })) })

const qa = [
  ["What are the white hills south of Lompoc?", "They are diatomite, a soft, light rock that has been mined in the hills just south of town since the 1890s. From the air the quarry cuts show up as bright white scars in the green hills."],
  ["What is diatomite made of?", "The fossil shells of microscopic algae called diatoms. Their shells settled on the floor of an ancient sea, piled up and turned into rock."],
  ["Is the Lompoc diatomite deposit really the biggest in the world?", "The U.S. Geological Survey describes the marine diatomite south of Lompoc as the world's largest producing diatomite district."],
  ["How long has diatomite been mined in Lompoc?", "Since the 1890s. Over the years the quarries passed from Celite to Johns-Manville, then to World Minerals, and Imerys held them by the 2000s."],
  ["What is diatomite used for?", "Mainly as a filter aid, to filter water, food and drinks. It also goes into fillers, absorbents and insulation."],
]
const qaEs = [
  ["¿Qué son los cerros blancos al sur de Lompoc?", "Son diatomita, una roca suave y ligera que se extrae de los cerros justo al sur del pueblo desde la década de 1890. Desde el aire, los cortes de la cantera se ven como marcas blancas brillantes entre los cerros verdes."],
  ["¿De qué está hecha la diatomita?", "De las conchas fósiles de algas microscópicas llamadas diatomeas. Sus conchas se asentaron en el fondo de un mar antiguo, se acumularon y se convirtieron en roca."],
  ["¿De verdad el depósito de diatomita de Lompoc es el más grande del mundo?", "El Servicio Geológico de Estados Unidos (USGS) describe la diatomita marina al sur de Lompoc como el distrito productor de diatomita más grande del mundo."],
  ["¿Desde cuándo se extrae diatomita en Lompoc?", "Desde la década de 1890. Con los años, las canteras pasaron de Celite a Johns-Manville, luego a World Minerals, y para los años 2000 eran de Imerys."],
  ["¿Para qué se usa la diatomita?", "Sobre todo como ayuda de filtración, para filtrar agua, alimentos y bebidas. También se usa en rellenos, absorbentes y aislantes."],
]

const content = `<p>The hills just south of Lompoc are made of fossils. The bright white patches you can see from the air, and from a few spots in town, are diatomite: a rock built from the shells of microscopic algae that lived in an ancient sea. We flew over the quarry in 3D and zoomed into the rock for a <a href="${REEL}" rel="nofollow">short video</a> in our Learning from Lompoc series; this is the longer version, with the sources.</p>
${fig("hills", "The white hills south of town. " + VID)}

<h2>Fossil shells of microscopic algae</h2>
${fig("diatoms", "Diatom shells, the building blocks of diatomite. " + ILL)}
<p>Diatomite is made of the fossil shells of diatoms, microscopic algae that build their shells out of silica, the same stuff as glass. When they died, the shells drifted down to the floor of an ancient sea and piled up, layer on layer, until the pile became rock. Today that seafloor is a range of hills on the south side of the Lompoc Valley.</p>
${fig("sea", "An ancient sea full of diatoms. " + ILL)}

<h2>The world's largest producing district</h2>
<p>The U.S. Geological Survey describes the marine diatomite deposit south of Lompoc as the world's largest producing diatomite district.</p>
${fig("wide", "The quarry district from above, looking across the white cuts. " + VID)}

<h2>Mined since the 1890s</h2>
<p>Mining in the Lompoc hills began in the 1890s. Over the next century the quarries changed hands from Celite to Johns-Manville, then to World Minerals, and Imerys held them by the 2000s. The white terraces you see from the air are the benches cut into the hills by more than a hundred years of quarrying.</p>
${fig("cuts", "A low pass along the white quarry cuts. " + VID)}

<h2>Its number one job: filtering</h2>
${fig("filter", "How a diatomite filter works: the porous shells catch particles and let clean water through. " + ILL)}
<p>Because the tiny shells are full of holes, a layer of diatomite works like an extremely fine sieve. Its main use is as a filter aid, to filter water, food and drinks. It also goes into fillers, absorbents and insulation. So a piece of the hills south of Lompoc may have passed through something you drank or ate this week.</p>

<h2>Local pros for water and job sites</h2>
<p>The video ended with two Lompoc businesses that are members of Lompoc Locals: <a href="/biz/wm-rieck-plumbing-co">Wm Rieck Plumbing Co</a>, a family-run plumbing company serving Lompoc since 1959, and <a href="/biz/west-coast-industries">West Coast Industries</a>, a locally owned portable restroom and sanitation service for events and construction sites. The hills filter the world's water; these two keep Lompoc's water flowing and its job sites clean.</p>
<p>More stories from this series: <a href="/blog/lompoc-first-mission-ruins">The Mission You Drive Past</a> and <a href="/blog/history-of-lompoc-california">The History of Lompoc, California</a>.</p>

${faqHtml("Quick answers", qa)}${ld(faqLd(qa))}

<div class="not-prose my-8 rounded-2xl border border-primary/20 bg-accent p-6">
<p class="text-lg font-bold text-accent-foreground">More Lompoc, every Monday</p>
<p class="mt-1 text-sm text-accent-foreground/85">One email a week with the events, the new places and the stories like this one. Free, no spam, unsubscribe anytime.</p>
<p class="mt-3"><a href="/subscribe?src=story-diatomite-hills" class="inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground no-underline">Get the Monday email →</a></p>
</div>
<p>Own a business in Lompoc? <a href="/for-businesses">List it on Lompoc Locals</a>.</p>
<div class="sources"><p>Sources: <a href="https://webarchive.library.unt.edu/eot2008/20081006035304/http:/pubs.usgs.gov/bul/b2209-e/b2209e.pdf" rel="nofollow">U.S. Geological Survey, Bulletin 2209-E (diatomite)</a> · <a href="https://thediggings.com/commodities/diatomite" rel="nofollow">The Diggings, diatomite</a> · <a href="https://ebsco.com/research-starters/earth-and-atmospheric-sciences/diatomite" rel="nofollow">EBSCO Research Starters, Diatomite</a> · <a href="https://zh.mindat.org/loc-92130.html" rel="nofollow">Mindat, Lompoc diatomite quarries</a> · <a href="https://search.library.wisc.edu/digital/AEEHB2IT65SPOS8F/text/A7WWL6FYEMD2549E" rel="nofollow">University of Wisconsin Digital Collections</a>. 3D terrain and imagery © Mapbox © Maxar, © OpenStreetMap contributors. The diatom, ancient-sea and filter pictures are our own illustrations, not microscope photographs.</p></div>`

const contentEs = `<p>Los cerros justo al sur de Lompoc están hechos de fósiles. Las manchas blancas brillantes que se ven desde el aire, y desde algunos puntos del pueblo, son diatomita: una roca formada por las conchas de algas microscópicas que vivieron en un mar antiguo. Volamos sobre la cantera en 3D y nos acercamos a la roca para un <a href="${REEL}" rel="nofollow">video corto</a> de nuestra serie Aprendiendo de Lompoc; esta es la versión larga, con las fuentes.</p>
${fig("hills", "Los cerros blancos al sur del pueblo. " + VID_ES)}

<h2>Conchas fósiles de algas microscópicas</h2>
${fig("diatoms", "Conchas de diatomeas, los ladrillos de la diatomita. " + ILL_ES)}
<p>La diatomita está hecha de las conchas fósiles de diatomeas, algas microscópicas que construyen su concha de sílice, el mismo material del vidrio. Al morir, las conchas bajaban al fondo de un mar antiguo y se acumulaban, capa sobre capa, hasta volverse roca. Hoy ese fondo marino es una cadena de cerros en el lado sur del valle de Lompoc.</p>
${fig("sea", "Un mar antiguo lleno de diatomeas. " + ILL_ES)}

<h2>El distrito productor más grande del mundo</h2>
<p>El Servicio Geológico de Estados Unidos (USGS) describe el depósito de diatomita marina al sur de Lompoc como el distrito productor de diatomita más grande del mundo.</p>
${fig("wide", "El distrito de la cantera desde arriba, sobre los cortes blancos. " + VID_ES)}

<h2>Se extrae desde la década de 1890</h2>
<p>La minería en los cerros de Lompoc empezó en la década de 1890. Durante el siglo siguiente las canteras pasaron de Celite a Johns-Manville, luego a World Minerals, y para los años 2000 eran de Imerys. Las terrazas blancas que se ven desde el aire son los bancos que más de cien años de extracción cortaron en los cerros.</p>
${fig("cuts", "Un vuelo bajo junto a los cortes blancos de la cantera. " + VID_ES)}

<h2>Su trabajo número uno: filtrar</h2>
${fig("filter", "Cómo funciona un filtro de diatomita: las conchas porosas atrapan partículas y dejan pasar el agua limpia. " + ILL_ES)}
<p>Como las conchas diminutas están llenas de agujeros, una capa de diatomita funciona como un colador finísimo. Su uso principal es como ayuda de filtración, para filtrar agua, alimentos y bebidas. También se usa en rellenos, absorbentes y aislantes. Así que un pedacito de los cerros al sur de Lompoc pudo haber pasado por algo que comiste o tomaste esta semana.</p>

<h2>Profesionales locales para el agua y las obras</h2>
<p>El video terminó con dos negocios de Lompoc que son miembros de Lompoc Locals: <a href="/es/biz/wm-rieck-plumbing-co">Wm Rieck Plumbing Co</a>, empresa de plomería familiar que sirve a Lompoc desde 1959, y <a href="/es/biz/west-coast-industries">West Coast Industries</a>, servicio local de baños portátiles y saneamiento para eventos y obras. Los cerros filtran el agua del mundo; estos dos mantienen el agua de Lompoc corriendo y sus obras limpias.</p>
<p>Más historias de esta serie: <a href="/es/blog/lompoc-first-mission-ruins">La misión frente a la que pasas</a> y <a href="/es/blog/history-of-lompoc-california">La historia de Lompoc, California</a>.</p>

${faqHtml("Respuestas rápidas", qaEs)}${ld(faqLd(qaEs))}

<div class="not-prose my-8 rounded-2xl border border-primary/20 bg-accent p-6">
<p class="text-lg font-bold text-accent-foreground">Más Lompoc, cada lunes</p>
<p class="mt-1 text-sm text-accent-foreground/85">Un correo por semana con los eventos, los lugares nuevos y historias como esta. Gratis, sin spam, cancela cuando quieras.</p>
<p class="mt-3"><a href="/es/subscribe?src=story-diatomite-hills" class="inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground no-underline">Quiero el correo del lunes →</a></p>
</div>
<p>¿Tienes un negocio en Lompoc? <a href="/es/for-businesses">Publícalo en Lompoc Locals</a>.</p>
<div class="sources"><p>Fuentes: <a href="https://webarchive.library.unt.edu/eot2008/20081006035304/http:/pubs.usgs.gov/bul/b2209-e/b2209e.pdf" rel="nofollow">Servicio Geológico de EE. UU., Boletín 2209-E (diatomita)</a> · <a href="https://thediggings.com/commodities/diatomite" rel="nofollow">The Diggings, diatomita</a> · <a href="https://ebsco.com/research-starters/earth-and-atmospheric-sciences/diatomite" rel="nofollow">EBSCO Research Starters, Diatomite</a> · <a href="https://zh.mindat.org/loc-92130.html" rel="nofollow">Mindat, canteras de diatomita de Lompoc</a> · <a href="https://search.library.wisc.edu/digital/AEEHB2IT65SPOS8F/text/A7WWL6FYEMD2549E" rel="nofollow">Colecciones digitales de la Universidad de Wisconsin</a>. Terreno e imágenes 3D © Mapbox © Maxar, © colaboradores de OpenStreetMap. Las imágenes de diatomeas, del mar antiguo y del filtro son ilustraciones nuestras, no fotografías de microscopio.</p></div>`

const row = {
  title: "The Hills Are Made of Fossils: Lompoc's White Diatomite Hills",
  excerpt: "The white hills south of Lompoc are diatomite, the fossil shells of microscopic algae from an ancient sea. The USGS calls it the world's largest producing diatomite district, mined since the 1890s, and its main job is filtering water, food and drinks.",
  titleEs: "Los cerros están hechos de fósiles: la diatomita blanca de Lompoc",
  excerptEs: "Los cerros blancos al sur de Lompoc son diatomita, las conchas fósiles de algas microscópicas de un mar antiguo. El USGS lo llama el distrito productor de diatomita más grande del mundo; se extrae desde la década de 1890 y su trabajo principal es filtrar agua, alimentos y bebidas.",
  meta: "The white hills south of Lompoc are diatomite: fossil shells of microscopic algae from an ancient sea. The world's largest producing diatomite district (USGS), mined since the 1890s, used mainly to filter water, food and drinks.",
  metaEs: "Los cerros blancos al sur de Lompoc son diatomita: conchas fósiles de algas microscópicas de un mar antiguo. El distrito productor de diatomita más grande del mundo (USGS), extraída desde la década de 1890 y usada sobre todo para filtrar.",
}
const tags = ["history", "diatomite", "geology", "landmarks", "learning from lompoc", "video", "topic:history"]
const sources = [
  { name: "U.S. Geological Survey: Bulletin 2209-E, diatomite", url: "https://webarchive.library.unt.edu/eot2008/20081006035304/http:/pubs.usgs.gov/bul/b2209-e/b2209e.pdf", kind: "primary" },
  { name: "The Diggings: diatomite", url: "https://thediggings.com/commodities/diatomite", kind: "outlet" },
  { name: "EBSCO Research Starters: Diatomite", url: "https://ebsco.com/research-starters/earth-and-atmospheric-sciences/diatomite", kind: "outlet" },
  { name: "Mindat: Lompoc diatomite quarries", url: "https://zh.mindat.org/loc-92130.html", kind: "outlet" },
  { name: "University of Wisconsin Digital Collections", url: "https://search.library.wisc.edu/digital/AEEHB2IT65SPOS8F/text/A7WWL6FYEMD2549E", kind: "primary" },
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

// Story: Lompoc's founding as a temperance colony (1874), the deed rule, the 1875 drugstore raid and the 1888 city
// (companion to the Dec 21 2026 Learning from Lompoc video). Facts + sources = content/social/video/out/temperance-dec21/notes.txt.
// Graphics = the video's illustrations (AI, artist's impression) + its satellite frame (imagery © Mapbox © Maxar, streets © OpenStreetMap).
// Check only (no uploads, no DB): DRY=1 node --env-file=.env.local scripts/blog/lompoc-temperance-colony.mjs
// Draft: node --env-file=.env.local scripts/blog/lompoc-temperance-colony.mjs
// Publish (after the video is posted): REEL=<instagram reel url> PUBLISH=1 node --env-file=.env.local scripts/blog/lompoc-temperance-colony.mjs
import { readFileSync } from "node:fs"
import { put } from "@vercel/blob"
import { neon } from "@neondatabase/serverless"
const dry = process.env.DRY === "1"
const sql = dry ? null : neon(process.env.DATABASE_URL)
const SLUG = "lompoc-temperance-colony"
const DIR = "content/social/video/out/temperance-dec21/web"
const COVER = "content/blog/covers/lompoc-temperance-colony.jpg"
const REEL = process.env.REEL || "https://www.instagram.com/lompoclocals/"
const publish = process.env.PUBLISH === "1"
if (publish && !process.env.REEL) throw new Error("set REEL to the posted reel url before publishing")
const [existing] = dry ? [] : await sql`select id, image_url, content from blog_posts where slug = ${SLUG}`
const want = ["t1", "grid", "t2", "t3", "t4"]
const urls = {}
for (const k of want) {
  readFileSync(`${DIR}/${k}.jpg`)
  const m = existing?.content?.match(new RegExp(`https://[^"]+/blog/temperance-${k}-[^"]+\\.jpg`))
  urls[k] = dry ? `https://example.invalid/blog/temperance-${k}.jpg` : m ? m[0] : (await put(`blog/temperance-${k}.jpg`, readFileSync(`${DIR}/${k}.jpg`), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url
}
readFileSync(COVER)
const imageUrl = dry ? "https://example.invalid/cover.jpg" : existing?.image_url ?? (await put("blog/lompoc-temperance-colony-cover.jpg", readFileSync(COVER), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url
const fig = (k, cap) => `<figure><img src="${urls[k]}" alt="${cap.replace(/"/g, "&quot;")}" loading="lazy"><figcaption>${cap}</figcaption></figure>`
const AI = "Artist's impression (illustration, Lompoc Locals), not a historical picture"
const AI_ES = "Impresión artística (ilustración, Lompoc Locals), no es una imagen histórica"
const SAT = "Today's Old Town from above, from our video (imagery © Mapbox © Maxar, streets © OpenStreetMap contributors)"
const SAT_ES = "El Old Town de hoy desde arriba, de nuestro video (imágenes © Mapbox © Maxar, calles © colaboradores de OpenStreetMap)"
const DEED = "“No vinous, malt, spirituous, or other intoxicating liquors shall ever be manufactured or sold upon any portion of the Lompoc and Mission Vieja Ranchos purchased by this corporation …”"
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`
const faqHtml = (title, qa) => `<h2>${title}</h2>` + qa.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join("")
const faqLd = (qa) => ({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: qa.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a.replace(/<[^>]+>/g, "") } })) })

const qa = [
  ["When was Lompoc founded?", "In the fall of 1874. The Lompoc Valley Land Company, a joint stock company formed under the California Immigrant Union, bought the old Lompoc and Mission Vieja ranchos and laid out the new town."],
  ["Was Lompoc a dry town?", "Yes. Lompoc was founded as a temperance colony: every land deed the company sold said no liquor could ever be made or sold on the land."],
  ["What happened in Lompoc in 1875?", "In August 1875 a group of local women with axes raided a drugstore that was selling liquor in secret, and destroyed its stock."],
  ["When did Lompoc become a city?", "The City of Lompoc incorporated on August 13, 1888."],
]
const qaEs = [
  ["¿Cuándo se fundó Lompoc?", "En el otoño de 1874. La Lompoc Valley Land Company, una sociedad por acciones formada bajo la California Immigrant Union, compró los antiguos ranchos Lompoc y Mission Vieja y trazó el pueblo nuevo."],
  ["¿Lompoc era un pueblo seco?", "Sí. Lompoc se fundó como una colonia de templanza: cada escritura de terreno que vendía la compañía decía que nunca se podría fabricar ni vender licor en esa tierra."],
  ["¿Qué pasó en Lompoc en 1875?", "En agosto de 1875 un grupo de mujeres del pueblo, con hachas, entró a una farmacia que vendía licor a escondidas y destruyó lo que tenía."],
  ["¿Cuándo se convirtió Lompoc en ciudad?", "La Ciudad de Lompoc se incorporó el 13 de agosto de 1888."],
]

const content = `<p>Lompoc was built as a town with one rule. When the town was laid out in 1874, every land deed carried the same line: no liquor, made or sold, ever. We told the story in a <a href="${REEL}" rel="nofollow">short video</a> this week; this is the longer version, with the dates and the sources.</p>
${fig("t1", "A new town in the valley, 1874. " + AI)}

<h2>1874 · A brand-new town</h2>
<p>In the fall of 1874 the Lompoc Valley Land Company, a joint stock company formed under the California Immigrant Union, bought the old Lompoc and Mission Vieja ranchos and founded the town of Lompoc. Then the company began selling lots. Below is today's Old Town from above, around Ocean Avenue and H Street.</p>
${fig("grid", SAT)}

<h2>One rule, written into every deed</h2>
${fig("t2", "A land deed of the 1870s. " + AI)}
<p>The colony was meant to be liquor-free. As the company sold its land, each deed included this proviso, quoted in the Santa Barbara Independent:</p>
<blockquote><p>${DEED}</p></blockquote>
<p>The Lompoc Valley Historical Society describes the same deeds, with rules against the making and selling of alcohol on every lot.</p>

<h2>August 1875 · The drugstore raid</h2>
${fig("t3", "Local women march on the drugstore, 1875. " + AI)}
<p>Keeping the town dry was not easy. In August 1875 a group of local women learned that a drugstore was selling liquor in secret. They went in with axes and destroyed the stock. Both the Independent and the Historical Society's account tell the story the same way.</p>

<h2>August 13, 1888 · A city</h2>
${fig("t4", "Main street of a growing town, 1888. " + AI)}
<p>The City of Lompoc incorporated on August 13, 1888. The colony of 1874 was now a city. For the long arc of the town's story, see <a href="/blog/history-of-lompoc-california">The History of Lompoc, California</a>, and for the people who shaped it, <a href="/blog/five-people-who-made-lompoc">Five People Who Made Lompoc</a>.</p>

${faqHtml("Quick answers", qa)}${ld(faqLd(qa))}

<div class="not-prose my-8 rounded-2xl border border-primary/20 bg-accent p-6">
<p class="text-lg font-bold text-accent-foreground">More Lompoc, every Monday</p>
<p class="mt-1 text-sm text-accent-foreground/85">One email a week with the events, the new places and the stories like this one. Free, no spam, unsubscribe anytime.</p>
<p class="mt-3"><a href="/subscribe?src=story-temperance" class="inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground no-underline">Get the Monday email →</a></p>
</div>
<div class="sources"><p>Sources: <a href="https://www.independent.com/2016/08/03/founding-lompoc/" rel="nofollow">Santa Barbara Independent, Michael Redmon, "The Founding of Lompoc" (2016)</a> · <a href="https://oldmentalkinhistory.com/2021/07/09/lompoc-fought-demon-rum-and-lost-by-merle-blasjo" rel="nofollow">Merle Blasjo, Lompoc Valley Historical Society (2021)</a> · <a href="https://cityoflompoc.com/community/history-of-lompoc" rel="nofollow">City of Lompoc, History of Lompoc</a> · <a href="https://en.wikipedia.org/wiki/Lompoc,_California" rel="nofollow">Wikipedia, Lompoc, California</a>. The pictures are illustrations, not historical images. Satellite imagery © Mapbox © Maxar; streets © OpenStreetMap contributors.</p></div>`

const contentEs = `<p>Lompoc se construyó como un pueblo con una sola regla. Cuando se trazó el pueblo en 1874, cada escritura de terreno llevaba la misma línea: nada de licor, ni fabricarlo ni venderlo, nunca. Contamos la historia en un <a href="${REEL}" rel="nofollow">video corto</a> esta semana; esta es la versión larga, con fechas y fuentes.</p>
${fig("t1", "Un pueblo nuevo en el valle, 1874. " + AI_ES)}

<h2>1874 · Un pueblo nuevo</h2>
<p>En el otoño de 1874 la Lompoc Valley Land Company, una sociedad por acciones formada bajo la California Immigrant Union, compró los antiguos ranchos Lompoc y Mission Vieja y fundó el pueblo de Lompoc. Después la compañía empezó a vender lotes. Abajo se ve el Old Town de hoy desde arriba, alrededor de Ocean Avenue y H Street.</p>
${fig("grid", SAT_ES)}

<h2>Una regla, escrita en cada escritura</h2>
${fig("t2", "Una escritura de terreno de la década de 1870. " + AI_ES)}
<p>La colonia debía ser libre de licor. Al vender su tierra, la compañía incluyó en cada escritura esta cláusula, citada por el Santa Barbara Independent (en inglés):</p>
<blockquote><p>${DEED}</p></blockquote>
<p>Es decir: nunca se fabricará ni se venderá licor de ningún tipo en esos ranchos. La Sociedad Histórica del Valle de Lompoc describe las mismas escrituras, con reglas contra la fabricación y venta de alcohol en cada lote.</p>

<h2>Agosto de 1875 · La redada a la farmacia</h2>
${fig("t3", "Mujeres del pueblo marchan hacia la farmacia, 1875. " + AI_ES)}
<p>Mantener el pueblo seco no fue fácil. En agosto de 1875 un grupo de mujeres del pueblo supo que una farmacia vendía licor a escondidas. Entraron con hachas y destruyeron lo que tenía. El Independent y el relato de la Sociedad Histórica cuentan la historia igual.</p>

<h2>13 de agosto de 1888 · Una ciudad</h2>
${fig("t4", "La calle principal de un pueblo que crece, 1888. " + AI_ES)}
<p>La Ciudad de Lompoc se incorporó el 13 de agosto de 1888. La colonia de 1874 ya era una ciudad. Para la historia completa del pueblo, lee <a href="/es/blog/history-of-lompoc-california">La historia de Lompoc, California</a>, y para las personas que la formaron, <a href="/es/blog/five-people-who-made-lompoc">Cinco personas que hicieron Lompoc</a>.</p>

${faqHtml("Respuestas rápidas", qaEs)}${ld(faqLd(qaEs))}

<div class="not-prose my-8 rounded-2xl border border-primary/20 bg-accent p-6">
<p class="text-lg font-bold text-accent-foreground">Más Lompoc, cada lunes</p>
<p class="mt-1 text-sm text-accent-foreground/85">Un correo por semana con los eventos, los lugares nuevos y historias como esta. Gratis, sin spam, cancela cuando quieras.</p>
<p class="mt-3"><a href="/es/subscribe?src=story-temperance" class="inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground no-underline">Quiero el correo del lunes →</a></p>
</div>
<div class="sources"><p>Fuentes: <a href="https://www.independent.com/2016/08/03/founding-lompoc/" rel="nofollow">Santa Barbara Independent, Michael Redmon, "The Founding of Lompoc" (2016)</a> · <a href="https://oldmentalkinhistory.com/2021/07/09/lompoc-fought-demon-rum-and-lost-by-merle-blasjo" rel="nofollow">Merle Blasjo, Sociedad Histórica del Valle de Lompoc (2021)</a> · <a href="https://cityoflompoc.com/community/history-of-lompoc" rel="nofollow">Ciudad de Lompoc, historia de Lompoc</a> · <a href="https://en.wikipedia.org/wiki/Lompoc,_California" rel="nofollow">Wikipedia, Lompoc, California</a>. Las imágenes son ilustraciones, no imágenes históricas. Imágenes satelitales © Mapbox © Maxar; calles © colaboradores de OpenStreetMap.</p></div>`

const row = {
  title: "The Town With One Rule: How Lompoc Was Founded as a Dry Colony",
  excerpt: "Lompoc was laid out in 1874 as a temperance colony, and every land deed said no liquor could ever be made or sold. In 1875 local women with axes raided a drugstore selling it in secret; in 1888 Lompoc became a city. Dates and sources.",
  titleEs: "El pueblo de una sola regla: cómo Lompoc se fundó como colonia seca",
  excerptEs: "Lompoc se trazó en 1874 como colonia de templanza, y cada escritura decía que nunca se podría fabricar ni vender licor. En 1875 mujeres con hachas entraron a una farmacia que lo vendía a escondidas; en 1888 Lompoc se volvió ciudad. Fechas y fuentes.",
  meta: "Lompoc was founded in 1874 as a temperance colony: every deed banned making or selling liquor. The August 1875 drugstore raid, and the city's incorporation on Aug 13, 1888, with sources.",
  metaEs: "Lompoc se fundó en 1874 como colonia de templanza: cada escritura prohibía fabricar o vender licor. La redada de agosto de 1875 y la incorporación de la ciudad el 13 de agosto de 1888, con fuentes.",
}
const tags = ["history", "founding", "temperance", "old town", "video", "topic:history"]
const sources = [
  { name: "Santa Barbara Independent: The Founding of Lompoc (2016)", url: "https://www.independent.com/2016/08/03/founding-lompoc/", kind: "outlet" },
  { name: "Merle Blasjo, Lompoc Valley Historical Society (2021)", url: "https://oldmentalkinhistory.com/2021/07/09/lompoc-fought-demon-rum-and-lost-by-merle-blasjo", kind: "outlet" },
  { name: "City of Lompoc: History of Lompoc", url: "https://cityoflompoc.com/community/history-of-lompoc", kind: "primary" },
  { name: "Wikipedia: Lompoc, California", url: "https://en.wikipedia.org/wiki/Lompoc,_California", kind: "reference" },
]
if (dry) {
  console.log("DRY ok:", SLUG, "| EN", content.length, "chars | ES", contentEs.length, "chars | images", want.join(","), "| tags", tags.length, "| sources", sources.length)
  process.exit(0)
}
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

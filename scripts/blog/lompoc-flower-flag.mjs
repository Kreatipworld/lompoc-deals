// Story: the flag Lompoc grew. Bodger Seeds' living flower flags (1942 and 2002) and the valley's flower-seed fields
// (companion to the Dec 16 2026 3D video "Lompoc grew a flag"). Facts + sources = content/social/video/out/seed-flag-dec16/notes.txt.
// Graphics = the video's own frames (3D terrain from Mapbox/Maxar; the flag drawn on the field is an illustration).
// Draft: node --env-file=.env.local scripts/blog/lompoc-flower-flag.mjs
// Publish (after the video is posted): REEL=<instagram reel url> PUBLISH=1 node --env-file=.env.local scripts/blog/lompoc-flower-flag.mjs
import { readFileSync } from "node:fs"
import { put } from "@vercel/blob"
import { neon } from "@neondatabase/serverless"
const sql = neon(process.env.DATABASE_URL)
const SLUG = "lompoc-flower-flag-bodger-seeds"
const DIR = "content/social/video/out/seed-flag-dec16/web"
const COVER = "content/blog/covers/lompoc-flower-flag-bodger-seeds.jpg"
const REEL = process.env.REEL || "https://www.instagram.com/lompoclocals/"
const publish = process.env.PUBLISH === "1"
if (publish && !process.env.REEL) throw new Error("set REEL to the posted reel url before publishing")
const [existing] = await sql`select id, image_url, content from blog_posts where slug = ${SLUG}`
const want = ["valley", "flag-1942", "flag-2002", "mural", "members"]
const urls = {}
for (const k of want) {
  const m = existing?.content?.match(new RegExp(`https://[^"]+/blog/flower-flag-${k}-[^"]+\\.jpg`))
  urls[k] = m ? m[0] : (await put(`blog/flower-flag-${k}.jpg`, readFileSync(`${DIR}/${k}.jpg`), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url
}
const imageUrl = existing?.image_url ?? (await put("blog/lompoc-flower-flag-cover.jpg", readFileSync(COVER), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url
const fig = (k, cap) => `<figure><img src="${urls[k]}" alt="${cap.replace(/"/g, "&quot;")}" loading="lazy"><figcaption>${cap}</figcaption></figure>`
const VID = "Frame from our 3D video (terrain and imagery © Mapbox © Maxar; the flag on the field is an illustration)"
const VID_ES = "Cuadro de nuestro video 3D (terreno e imágenes © Mapbox © Maxar; la bandera en el campo es una ilustración)"
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`
const faqHtml = (title, qa) => `<h2>${title}</h2>` + qa.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join("")
const faqLd = (qa) => ({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: qa.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a.replace(/<[^>]+>/g, "") } })) })

const qa = [
  ["What was the Lompoc flower flag?", "A full-size American flag grown from living flowers by Bodger Seeds in the Lompoc Valley. The first was planted in 1942 to salute the men and women serving in World War II. It was planted again in the 1940s and in 1952, and one last time in 2002 as a salute after September 11."],
  ["How big was the 2002 flower flag?", "About 740 by 390 feet, roughly 6.6 acres, made of about 417,000 red, white and blue larkspur, according to the Lompoc Valley Chamber of Commerce. It was dedicated on Flag Day, June 14, 2002."],
  ["Where was the flower flag?", "On Bodger's fields on the west side of Lompoc; the 2002 flag could be seen from V Street, south of Ocean Avenue. The fields are private land and the flag has not been planted since 2002."],
  ["Why was Lompoc called the flower seed capital of the world?", "From the early 1900s the valley's mild, foggy, windy climate made it ideal for growing flowers for seed, and companies like Burpee and Bodger planted thousands of acres. By the 1960s and '70s Lompoc was known as the flower seed capital of the world. Most of that industry moved overseas later, and only a few acres of seed flowers remain."],
  ["Can I still see the flower flag?", "Yes, on a wall: the Great Floral Flag mural at 131 South H Street in downtown Lompoc, painted in 1999 for the Lompoc Mural Society, shows the 1942 flag."],
]
const qaEs = [
  ["¿Qué fue la bandera de flores de Lompoc?", "Una bandera de Estados Unidos de tamaño gigante, sembrada con flores vivas por Bodger Seeds en el Valle de Lompoc. La primera se plantó en 1942 como saludo a quienes servían en la Segunda Guerra Mundial. Se volvió a plantar en los años cuarenta y en 1952, y una última vez en 2002 como homenaje después del 11 de septiembre."],
  ["¿Qué tan grande era la bandera de flores de 2002?", "Unos 740 por 390 pies, cerca de 6.6 acres, con unas 417,000 espuelas de caballero (larkspur) rojas, blancas y azules, según la Cámara de Comercio del Valle de Lompoc. Se dedicó el Día de la Bandera, el 14 de junio de 2002."],
  ["¿Dónde estaba la bandera de flores?", "En los campos de Bodger en el oeste de Lompoc; la bandera de 2002 se veía desde la calle V, al sur de Ocean Avenue. Los campos son terreno privado y la bandera no se ha vuelto a plantar desde 2002."],
  ["¿Por qué llamaban a Lompoc la capital mundial de la semilla de flores?", "Desde principios del siglo XX, el clima suave, con niebla y viento, hizo del valle un lugar ideal para cultivar flores para semilla, y empresas como Burpee y Bodger sembraron miles de acres. En los años sesenta y setenta Lompoc era conocida como la capital mundial de la semilla de flores. Después, la mayor parte de esa industria se fue al extranjero y hoy quedan pocos acres."],
  ["¿Todavía se puede ver la bandera de flores?", "Sí, en una pared: el mural Great Floral Flag, en el 131 de la calle South H, en el centro de Lompoc, pintado en 1999 para la Lompoc Mural Society, muestra la bandera de 1942."],
]
const box = (es) => es
  ? `<div class="not-prose my-8 rounded-2xl border border-primary/20 bg-accent p-6">
<p class="text-lg font-bold text-accent-foreground">Más Lompoc, cada lunes</p>
<p class="mt-1 text-sm text-accent-foreground/85">Un correo por semana con los eventos, los lugares nuevos y historias como esta. Gratis, sin spam, cancela cuando quieras.</p>
<p class="mt-3"><a href="/es/subscribe?src=story-seed-capital" class="inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground no-underline">Quiero el correo del lunes →</a></p>
</div>`
  : `<div class="not-prose my-8 rounded-2xl border border-primary/20 bg-accent p-6">
<p class="text-lg font-bold text-accent-foreground">More Lompoc, every Monday</p>
<p class="mt-1 text-sm text-accent-foreground/85">One email a week with the events, the new places and the stories like this one. Free, no spam, unsubscribe anytime.</p>
<p class="mt-3"><a href="/subscribe?src=story-seed-capital" class="inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground no-underline">Get the Monday email →</a></p>
</div>`
const SOURCES = `<a href="https://sblafco.specialdistrict.org/files/eeed3c440/WebPage+%28Floral+Flag+article%29.pdf" rel="nofollow">Lompoc Valley Chamber of Commerce &amp; Visitors Bureau, "The Bodger Floral Flag, June 2002"</a> · <a href="https://www.independent.com/2025/08/25/what-will-become-of-lompocs-bodger-meadows/" rel="nofollow">Santa Barbara Independent, "What Will Become of Lompoc's Bodger Meadows?" (2025)</a> · <a href="https://www.santamariasun.com/news-2/lompocs-once-prolific-flower-seed-industry-has-only-a-few-acres-left-but-tradition-hangs-on-14790820/" rel="nofollow">Santa Maria Sun, "Lompoc's once prolific flower-seed industry has only a few acres left" (2014)</a> · <a href="https://pacifichorticulture.org/articles/sweet-peas-in-california-a-fragrant-but-fading-memory/" rel="nofollow">Pacific Horticulture, "Sweet Peas in California"</a> · <a href="https://www.lompocmurals.com/?p=201" rel="nofollow">Lompoc Mural Society, "Great Floral Flag"</a> · <a href="https://blogs.chapman.edu/huell-howser-archives/2002/09/27/flower-flag-visiting-1013/" rel="nofollow">Huell Howser Archives at Chapman University, "Flower Flag" (2002)</a>`
const MEMBERS = `<p>The valley still grows flowers, and two Lompoc Locals members keep them in town: <a href="/biz/lompoc-valley-florist">Lompoc Valley Florist</a> at 322 N H St, family-owned since 1984, and <a href="/biz/the-garden-shoppe">The Garden Shoppe</a> at 122 W Ocean Ave, with locally made garden decor, succulents and gifts.</p>`
const MEMBERS_ES = `<p>El valle todavía cultiva flores, y dos miembros de Lompoc Locals las mantienen en el pueblo: <a href="/es/biz/lompoc-valley-florist">Lompoc Valley Florist</a>, en el 322 N H St, negocio familiar desde 1984, y <a href="/es/biz/the-garden-shoppe">The Garden Shoppe</a>, en el 122 W Ocean Ave, con decoración de jardín hecha en la zona, suculentas y regalos.</p>`

const content = `<p>For most of the 1900s, summer in the Lompoc Valley came in stripes: whole fields of sweet peas, larkspur, calendula and zinnias grown not for bouquets but for their seed. Twice, a seed company here took that idea as far as it could go and grew an American flag out of living flowers. We flew a <a href="${REEL}" rel="nofollow">3D video</a> over the field this week; this is the longer story.</p>
${fig("valley", "The Lompoc Valley, with the Pacific fog rolling in from the west. " + VID)}

<h2>Why flowers grew here</h2>
<p>The valley sits at the end of an open gap in the coast. Every afternoon the Pacific pushes fog and a steady wind up the Santa Ynez River, so summers stay cool and even. For seed growers that was gold: the wind and fog take the edge off the summer heat, and the flowers can grow on to seed. W. Atlee Burpee came in 1909 for the sweet peas, Bodger Seeds arrived in 1920, and over the following decades the lower valley turned into a patchwork of color. By the 1960s and '70s, growers here called Lompoc the flower seed capital of the world.</p>

<h2>1942: a flag made of flowers</h2>
${fig("flag-1942", "1942: Bodger Seeds plants a living flag with 48 stars. Illustration. " + VID)}
<p>In 1942, with the country at war, Bodger Seeds planted rows of red, white and blue larkspur in the shape of the American flag to salute the men and women serving in World War II. It was billed as the largest flag in the world and dedicated on July 4, 1942, with a crowd at Ryon Park. Newspapers across the country printed photos of it. Bodger planted it again in the 1940s, and in 1952 for the first Lompoc Flower Festival, when visitors from every state came to drive the fields.</p>

<h2>2002: one last time</h2>
${fig("flag-2002", "2002: about 417,000 larkspur, 740 by 390 feet. Illustration. " + VID)}
<p>Fifty years later, after September 11, Howard Bodger and his son Jack decided to grow it once more. The 2002 flag measured about 740 by 390 feet, about 6.6 acres, with stripes 30 feet wide and stars about 24 feet across. It took roughly 417,000 larkspur: about 165,000 red, 165,000 white and 67,000 blue. It was dedicated on Flag Day, June 14, 2002, and could be seen from V Street, south of Ocean Avenue. Bodger paid the cost, around $65,000.</p>
<p>It was the last one. In 2009 Bodger sold most of its product lines and its Lompoc fields turned to vegetables. Most of the valley's seed growing moved overseas, and only a few acres of seed flowers are left.</p>

<h2>Where to see it today</h2>
${fig("mural", "The Great Floral Flag mural, 131 South H Street. Graphic from our video.")}
<p>The flag still flies downtown, on a wall. The <strong>Great Floral Flag</strong> mural at <strong>131 South H Street</strong>, painted in 1999 for the Lompoc Mural Society, shows the 1942 field in bloom. It's a short walk from the rest of the murals on H Street and Ocean Avenue.</p>
${fig("members", "Lompoc Locals members Lompoc Valley Florist and The Garden Shoppe, downtown. Their photos.")}
${MEMBERS}
<p>For more of Lompoc's history, read <a href="/blog/five-people-who-made-lompoc">Five People Who Made Lompoc</a> and <a href="/blog/history-of-lompoc-california">The History of Lompoc, California</a>.</p>
${faqHtml("Quick answers", qa)}${ld(faqLd(qa))}
${box(false)}
<p>Own a business in Lompoc? <a href="/for-businesses">List it on Lompoc Locals</a>.</p>
<div class="sources"><p>Sources: ${SOURCES}. 3D frames: terrain and imagery © Mapbox © Maxar; the flag drawn on the field is an illustration of the 740 × 390 ft flag, not a photo.</p></div>`

const contentEs = `<p>Durante gran parte del siglo XX, el verano en el Valle de Lompoc llegaba en franjas: campos enteros de chícharo de olor, espuela de caballero, caléndula y zinnias sembrados no para ramos, sino por su semilla. Dos veces, una empresa de semillas de aquí llevó esa idea al extremo y cultivó una bandera de Estados Unidos con flores vivas. Esta semana volamos un <a href="${REEL}" rel="nofollow">video 3D</a> sobre el campo; esta es la historia larga.</p>
${fig("valley", "El Valle de Lompoc, con la niebla del Pacífico entrando desde el oeste. " + VID_ES)}

<h2>Por qué aquí crecían flores</h2>
<p>El valle está al final de una abertura en la costa. Cada tarde el Pacífico empuja niebla y un viento constante por el río Santa Ynez, así que los veranos son frescos y parejos. Para los productores de semilla eso valía oro: el viento y la niebla suavizan el calor del verano, y las flores pueden llegar a dar semilla. W. Atlee Burpee llegó en 1909 por el chícharo de olor, Bodger Seeds en 1920, y en las décadas siguientes el valle bajo se volvió un mosaico de colores. Para los años sesenta y setenta, los productores llamaban a Lompoc la capital mundial de la semilla de flores.</p>

<h2>1942: una bandera hecha de flores</h2>
${fig("flag-1942", "1942: Bodger Seeds siembra una bandera viva con 48 estrellas. Ilustración. " + VID_ES)}
<p>En 1942, con el país en guerra, Bodger Seeds plantó surcos de espuela de caballero roja, blanca y azul con la forma de la bandera para saludar a quienes servían en la Segunda Guerra Mundial. Se anunció como la bandera más grande del mundo y se dedicó el 4 de julio de 1942, con una multitud en Ryon Park. Periódicos de todo el país publicaron sus fotos. Bodger la volvió a plantar en los años cuarenta, y en 1952 para el primer Festival de las Flores de Lompoc, cuando llegaron visitantes de todos los estados a recorrer los campos.</p>

<h2>2002: una última vez</h2>
${fig("flag-2002", "2002: unas 417,000 espuelas de caballero, 740 por 390 pies. Ilustración. " + VID_ES)}
<p>Cincuenta años después, tras el 11 de septiembre, Howard Bodger y su hijo Jack decidieron sembrarla una vez más. La bandera de 2002 medía unos 740 por 390 pies, cerca de 6.6 acres, con franjas de 30 pies de ancho y estrellas de unos 24 pies. Hicieron falta unas 417,000 espuelas de caballero: unas 165,000 rojas, 165,000 blancas y 67,000 azules. Se dedicó el Día de la Bandera, el 14 de junio de 2002, y se veía desde la calle V, al sur de Ocean Avenue. Bodger pagó el costo, unos $65,000.</p>
<p>Fue la última. En 2009 Bodger vendió la mayoría de sus líneas de producto y sus campos de Lompoc pasaron a hortalizas. Casi todo el cultivo de semilla del valle se fue al extranjero, y hoy quedan pocos acres de flores para semilla.</p>

<h2>Dónde verla hoy</h2>
${fig("mural", "El mural Great Floral Flag, 131 South H Street. Gráfico de nuestro video.")}
<p>La bandera sigue en el centro, en una pared. El mural <strong>Great Floral Flag</strong>, en el <strong>131 de la calle South H</strong>, pintado en 1999 para la Lompoc Mural Society, muestra el campo de 1942 en flor. Está a unos pasos del resto de los murales de la calle H y Ocean Avenue.</p>
${fig("members", "Los miembros de Lompoc Locals Lompoc Valley Florist y The Garden Shoppe, en el centro. Fotos de ellos.")}
${MEMBERS_ES}
<p>Para más historia de Lompoc, lee <a href="/es/blog/five-people-who-made-lompoc">Cinco personas que hicieron Lompoc</a> y <a href="/es/blog/history-of-lompoc-california">La historia de Lompoc, California</a>.</p>
${faqHtml("Respuestas rápidas", qaEs)}${ld(faqLd(qaEs))}
${box(true)}
<p>¿Tienes un negocio en Lompoc? <a href="/es/for-businesses">Ponlo en Lompoc Locals</a>.</p>
<div class="sources"><p>Fuentes: ${SOURCES}. Cuadros 3D: terreno e imágenes © Mapbox © Maxar; la bandera dibujada en el campo es una ilustración de la bandera de 740 × 390 pies, no una foto.</p></div>`

const row = {
  title: "The Flag Lompoc Grew: Bodger Seeds' Living Flower Flags of 1942 and 2002",
  excerpt: "Lompoc was once the flower seed capital of the world, and twice a seed company here grew an American flag out of living larkspur. The 1942 and 2002 flags, the numbers, why the valley grew flowers, and where to see the flag today.",
  titleEs: "La bandera que Lompoc cultivó: las banderas de flores vivas de Bodger Seeds en 1942 y 2002",
  excerptEs: "Lompoc fue la capital mundial de la semilla de flores, y dos veces una empresa de aquí cultivó una bandera de Estados Unidos con espuela de caballero viva. Las banderas de 1942 y 2002, las cifras, por qué el valle daba flores y dónde ver la bandera hoy.",
  meta: "Lompoc's living flower flags: Bodger Seeds grew an American flag from larkspur in 1942 and again in 2002 (740 x 390 ft, about 417,000 flowers). The flower seed capital story and the Great Floral Flag mural.",
  metaEs: "Las banderas de flores vivas de Lompoc: Bodger Seeds sembró una bandera con espuela de caballero en 1942 y otra vez en 2002 (740 x 390 pies, unas 417,000 flores). La capital de la semilla de flores y el mural Great Floral Flag.",
}
const tags = ["history", "flowers", "flower fields", "bodger seeds", "murals", "topic:history", "video"]
const sources = [
  { name: "Lompoc Valley Chamber of Commerce & Visitors Bureau: The Bodger Floral Flag, June 2002", url: "https://sblafco.specialdistrict.org/files/eeed3c440/WebPage+%28Floral+Flag+article%29.pdf", kind: "primary" },
  { name: "Santa Barbara Independent: What Will Become of Lompoc's Bodger Meadows? (2025)", url: "https://www.independent.com/2025/08/25/what-will-become-of-lompocs-bodger-meadows/", kind: "outlet" },
  { name: "Santa Maria Sun: Lompoc's once prolific flower-seed industry (2014)", url: "https://www.santamariasun.com/news-2/lompocs-once-prolific-flower-seed-industry-has-only-a-few-acres-left-but-tradition-hangs-on-14790820/", kind: "outlet" },
  { name: "Pacific Horticulture: Sweet Peas in California", url: "https://pacifichorticulture.org/articles/sweet-peas-in-california-a-fragrant-but-fading-memory/", kind: "outlet" },
  { name: "Lompoc Mural Society: Great Floral Flag", url: "https://www.lompocmurals.com/?p=201", kind: "primary" },
  { name: "Huell Howser Archives, Chapman University: Flower Flag (2002)", url: "https://blogs.chapman.edu/huell-howser-archives/2002/09/27/flower-flag-visiting-1013/", kind: "outlet" },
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
// both-way links: older history posts point to this one (only once it is public)
if (publish) {
  const en = `<p><strong>Related:</strong> <a href="/blog/${SLUG}">The flag Lompoc grew</a>: Bodger Seeds' living flower flags of 1942 and 2002, and where to see the flag today.</p>`
  const es = `<p><strong>Relacionado:</strong> <a href="/es/blog/${SLUG}">La bandera que Lompoc cultivó</a>: las banderas de flores vivas de Bodger Seeds en 1942 y 2002, y dónde verla hoy.</p>`
  const ins = (html, block) => html.includes('<div class="sources">') ? html.replace('<div class="sources">', block + '<div class="sources">') : html + block
  for (const slug of ["history-of-lompoc-california", "five-people-who-made-lompoc"]) {
    const [p] = await sql`select id, content, content_es from blog_posts where slug = ${slug}`
    if (!p || p.content.includes(`/blog/${SLUG}`)) { console.log("skip", slug); continue }
    await sql`update blog_posts set content = ${ins(p.content, en)}, content_es = ${p.content_es ? ins(p.content_es, es) : p.content_es}, updated_at = now() where id = ${p.id}`
    console.log("linked", slug)
  }
}

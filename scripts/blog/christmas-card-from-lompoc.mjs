// Story: "A Christmas card from Lompoc Locals" (companion to the Dec 24 2026 video). No history claims: five real places
// (satellite imagery, Mapbox/Maxar) and the 22 paying members whose logos hang on the tree. Notes + member list =
// content/social/video/out/christmas-card-dec24/{notes.txt,members.json}. Graphics = the video's own frames (web/).
// Dry run (no writes, prints the post):  DRY=1 node --env-file=.env.local scripts/blog/christmas-card-from-lompoc.mjs
// Draft:   node --env-file=.env.local scripts/blog/christmas-card-from-lompoc.mjs
// Publish (after the video is posted): REEL=<instagram reel url> PUBLISH=1 node --env-file=.env.local scripts/blog/christmas-card-from-lompoc.mjs
import { readFileSync } from "node:fs"
import { put } from "@vercel/blob"
import { neon } from "@neondatabase/serverless"
const sql = neon(process.env.DATABASE_URL)
const SLUG = "christmas-card-from-lompoc"
const DIR = "content/social/video/out/christmas-card-dec24/web"
const COVER = "content/blog/covers/christmas-card-from-lompoc.jpg"
const REEL = process.env.REEL || "https://www.instagram.com/lompoclocals_/"
const publish = process.env.PUBLISH === "1"
const dry = process.env.DRY === "1"
if (publish && !process.env.REEL) throw new Error("set REEL to the posted reel url before publishing")
const [existing] = await sql`select id, image_url, content from blog_posts where slug = ${SLUG}`
const want = ["oldtown", "mission", "mhills", "vv", "farms", "tree", "end"]
const urls = {}
for (const k of want) {
  const m = existing?.content?.match(new RegExp(`https://[^"]+/blog/christmas-card-${k}-[^"]+\\.jpg`))
  urls[k] = m ? m[0] : dry ? `file://${DIR}/sq-${k}.jpg` : (await put(`blog/christmas-card-${k}.jpg`, readFileSync(`${DIR}/sq-${k}.jpg`), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url
}
const imageUrl = existing?.image_url ?? (dry ? `file://${COVER}` : (await put("blog/christmas-card-from-lompoc-cover.jpg", readFileSync(COVER), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url)
const fig = (k, cap) => `<figure><img src="${urls[k]}" alt="${cap.replace(/"/g, "&quot;")}" loading="lazy"><figcaption>${cap}</figcaption></figure>`
const SAT = "Frame from our video. Satellite imagery © Mapbox © Maxar"
const SAT_ES = "Cuadro de nuestro video. Imágenes satelitales © Mapbox © Maxar"

// Same 22 paying members, same order as the tree (newest on top). Rey's Liquor Store (no alcohol promotion) and
// Santa Robin (no logo) are not on the tree, so they are not named here either.
const M = [
  ["benchmark-flooring-tile", "Benchmark Flooring &amp; Tile"], ["vargas-jewelers-trophies-awards", "Vargas Jewelers Trophies &amp; Awards"],
  ["in-out-tires-lpc", "In&amp;Out Tires"], ["wm-rieck-plumbing-co", "Wm Rieck Plumbing Co"], ["the-garden-shoppe", "The Garden Shoppe"],
  ["live-love-dance-productions", "Live &amp; Love Dance Productions"], ["paisano-s-family-barbershop", "Paisano’s Family Barbershop"],
  ["arthur-a-wise-inc", "Arthur A. Wise, Inc."], ["sweet-baking-co", "Sweet Baking Co."], ["hangar-7-social-house", "Hangar 7 Social House"],
  ["lompoc-valley-florist", "Lompoc Valley Florist"], ["toro-loco", "Toro Loco"], ["panader-a-don-tacho", "Panadería Don Tacho"],
  ["taqueria-don-tacho", "Taqueria Don Tacho"], ["empire-real-estate-group-maressa-the-realtor", "Maressa the Realtor (Empire Real Estate Group)"],
  ["primeshield-pest-solutions", "PrimeShield Pest Solutions"], ["js-glass-co", "J's Glass Co"], ["west-coast-industries", "West Coast Industries"],
  ["clark-builders-inc", "Clark Builders, Inc."], ["the-waxed-honey", "The Waxed Honey"], ["the-morning-stop", "The Morning Stop"], ["eddies-grill", "Eddie's Grill"],
]
const list = (pre, newest, and) => {
  const items = M.map(([s, n], i) => `<li><a href="${pre}/biz/${s}">${n}</a>${i === 0 ? ` <em>(${newest})</em>` : ""}</li>`)
  return `<ul>${items.join("")}</ul>`
}

const content = `<p>Merry Christmas, Lompoc. This year our holiday card goes to the whole valley: from Old Town to Vandenberg Village, to every farm out past the edge of town. Watch the <a href="${REEL}" rel="nofollow">short video</a>, then take the same trip here, one gift tag at a time.</p>

<h2>To Old Town</h2>
${fig("oldtown", "Old Town Lompoc, with the star at H Street and Ocean Avenue. " + SAT)}
<p>The blocks around H Street and Ocean Avenue, where the theatre, the shops and the Saturday night lights are. If you are still finishing your list, our <a href="/blog/christmas-in-lompoc-2026">Christmas in Lompoc guide</a> has the shops and the month's events in one place.</p>

<h2>To La Purísima</h2>
${fig("mission", "La Purísima Mission State Historic Park. " + SAT)}
<p>La Purísima Mission State Historic Park, on the north side of the valley. Read the <a href="/blog/la-purisima-mission-lompoc">story of the mission</a>, or the one about <a href="/blog/lompoc-first-mission-ruins">its first site, inside town</a>.</p>

<h2>To Mission Hills and Vandenberg Village</h2>
${fig("mhills", "Mission Hills. " + SAT)}
${fig("vv", "Vandenberg Village. " + SAT)}
<p>The neighborhoods up on the hills north of the city, where a lot of Lompoc's families, and a lot of Vandenberg's, call home.</p>

<h2>To every farm in the valley</h2>
${fig("farms", "Farm fields in the Lompoc Valley, west of town. " + SAT)}
<p>The fields that gave Lompoc its old nickname. Read <a href="/blog/lompoc-flower-fields-seed-capital">how the valley became the Seed Capital of the World</a>.</p>

<h2>And to the local shops that keep our town glowing</h2>
${fig("tree", "The tree from our video: one ornament for every Lompoc Locals member, newest on top. Logos courtesy of our members")}
<p>Every ornament on our tree is a Lompoc business that backs Lompoc Locals all year long. They are the reason this site, the stories and the weekly email exist. Thank you:</p>
${list("", "newest member")}
<p>Where is your favorite Christmas spot in Lompoc? Tell us in the comments on the <a href="${REEL}" rel="nofollow">video</a>.</p>
${fig("end", "Merry Christmas &amp; Feliz Navidad from Lompoc Locals")}

<div class="not-prose my-8 rounded-2xl border border-primary/20 bg-accent p-6">
<p class="text-lg font-bold text-accent-foreground">Lompoc's stories in your inbox</p>
<p class="mt-1 text-sm text-accent-foreground/85">One email a week with the events, the new places and stories like this one. Free, no spam, unsubscribe anytime.</p>
<p class="mt-3"><a href="/subscribe?src=story-christmas-card" class="inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground no-underline">Get the email →</a></p>
</div>
<p>Own a business in Lompoc? <a href="/for-businesses?src=story-christmas-card">List it on Lompoc Locals</a>.</p>
<div class="sources"><p>Satellite imagery © <a href="https://www.mapbox.com/about/maps/" rel="nofollow">Mapbox</a> © Maxar. Place: <a href="https://www.parks.ca.gov/?page_id=598" rel="nofollow">California State Parks, La Purísima Mission SHP</a>. Logos courtesy of our members.</p></div>`

const contentEs = `<p>Feliz Navidad, Lompoc. Este año nuestra tarjeta navideña va para todo el valle: desde Old Town hasta Vandenberg Village, hasta cada rancho más allá del pueblo. Mira el <a href="${REEL}" rel="nofollow">video corto</a> y luego haz aquí el mismo recorrido, una etiqueta de regalo a la vez.</p>

<h2>Para Old Town</h2>
${fig("oldtown", "Old Town Lompoc, con la estrella en H Street y Ocean Avenue. " + SAT_ES)}
<p>Las cuadras alrededor de H Street y Ocean Avenue, donde están el teatro, las tiendas y las luces del sábado en la noche. Si todavía te faltan regalos, nuestra <a href="/es/blog/christmas-in-lompoc-2026">guía de Navidad en Lompoc</a> tiene las tiendas y los eventos del mes en un solo lugar.</p>

<h2>Para La Purísima</h2>
${fig("mission", "Parque Histórico Estatal Misión La Purísima. " + SAT_ES)}
<p>El Parque Histórico Estatal Misión La Purísima, al norte del valle. Lee la <a href="/es/blog/la-purisima-mission-lompoc">historia de la misión</a>, o la de <a href="/es/blog/lompoc-first-mission-ruins">su primer sitio, dentro del pueblo</a>.</p>

<h2>Para Mission Hills y Vandenberg Village</h2>
${fig("mhills", "Mission Hills. " + SAT_ES)}
${fig("vv", "Vandenberg Village. " + SAT_ES)}
<p>Los vecindarios en las lomas al norte de la ciudad, donde viven muchas familias de Lompoc y muchas de Vandenberg.</p>

<h2>Para cada rancho del valle</h2>
${fig("farms", "Campos de cultivo en el Valle de Lompoc, al oeste del pueblo. " + SAT_ES)}
<p>Los campos que le dieron a Lompoc su viejo apodo. Lee <a href="/es/blog/lompoc-flower-fields-seed-capital">cómo el valle se volvió la Capital Mundial de la Semilla</a>.</p>

<h2>Y para los negocios locales que mantienen brillando al pueblo</h2>
${fig("tree", "El árbol de nuestro video: un adorno por cada miembro de Lompoc Locals, el más nuevo arriba. Logotipos cortesía de nuestros miembros")}
<p>Cada adorno de nuestro árbol es un negocio de Lompoc que apoya a Lompoc Locals todo el año. Gracias a ellos existen este sitio, las historias y el correo semanal. Gracias:</p>
${list("/es", "miembro más nuevo")}
<p>¿Cuál es tu lugar navideño favorito en Lompoc? Cuéntanos en los comentarios del <a href="${REEL}" rel="nofollow">video</a>.</p>
${fig("end", "Merry Christmas y Feliz Navidad de parte de Lompoc Locals")}

<div class="not-prose my-8 rounded-2xl border border-primary/20 bg-accent p-6">
<p class="text-lg font-bold text-accent-foreground">Las historias de Lompoc en tu correo</p>
<p class="mt-1 text-sm text-accent-foreground/85">Un correo por semana con los eventos, los lugares nuevos e historias como esta. Gratis, sin spam, cancela cuando quieras.</p>
<p class="mt-3"><a href="/es/subscribe?src=story-christmas-card" class="inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground no-underline">Quiero el correo →</a></p>
</div>
<p>¿Tienes un negocio en Lompoc? <a href="/es/for-businesses?src=story-christmas-card">Ponlo en Lompoc Locals</a>.</p>
<div class="sources"><p>Imágenes satelitales © <a href="https://www.mapbox.com/about/maps/" rel="nofollow">Mapbox</a> © Maxar. Lugar: <a href="https://www.parks.ca.gov/?page_id=598" rel="nofollow">California State Parks, Misión La Purísima</a>. Logotipos cortesía de nuestros miembros.</p></div>`

const row = {
  title: "A Christmas Card from Lompoc Locals",
  excerpt: "Merry Christmas, Lompoc: a holiday card for the whole valley, from Old Town and La Purísima to Vandenberg Village and every farm, and a thank-you to the 22 local businesses on our tree.",
  titleEs: "Una tarjeta de Navidad de Lompoc Locals",
  excerptEs: "Feliz Navidad, Lompoc: una tarjeta para todo el valle, desde Old Town y La Purísima hasta Vandenberg Village y cada rancho, y las gracias a los 22 negocios locales de nuestro árbol.",
  meta: "Merry Christmas from Lompoc Locals: a holiday card to Old Town, La Purísima, Mission Hills, Vandenberg Village and the Lompoc Valley farms, plus the local businesses that make it possible.",
  metaEs: "Feliz Navidad de parte de Lompoc Locals: una tarjeta para Old Town, La Purísima, Mission Hills, Vandenberg Village y los ranchos del Valle de Lompoc, y los negocios locales que lo hacen posible.",
}
const tags = ["christmas", "holidays", "members", "shop local", "video", "topic:community"]
const sources = [
  { name: "Mapbox / Maxar satellite imagery", url: "https://www.mapbox.com/about/maps/", kind: "primary" },
  { name: "California State Parks: La Purísima Mission SHP", url: "https://www.parks.ca.gov/?page_id=598", kind: "primary" },
]
if (dry) {
  console.log("DRY RUN (no writes):", existing ? `would update ${existing.id}` : "would insert", SLUG)
  console.log(row.title, "|", row.titleEs); console.log("images:", Object.values(urls).concat(imageUrl).join("\n  "))
  console.log("EN chars", content.length, "ES chars", contentEs.length, "members", M.length)
  process.exit(0)
}
if (existing) {
  await sql`update blog_posts set title=${row.title}, excerpt=${row.excerpt}, content=${content}, title_es=${row.titleEs}, excerpt_es=${row.excerptEs},
    content_es=${contentEs}, meta_description=${row.meta}, meta_description_es=${row.metaEs}, tags=${JSON.stringify(tags)}::jsonb, sources=${JSON.stringify(sources)}::jsonb, image_url=${imageUrl},
    status=${publish ? "published" : "draft"}, published_at=${publish ? new Date() : null}, updated_at=now() where id=${existing.id}`
  console.log("updated", existing.id, publish ? "PUBLISHED" : "draft")
} else {
  const [r] = await sql`insert into blog_posts (slug, title, excerpt, content, image_url, category, tags, sources, status, published_at, author_name, meta_description, title_es, excerpt_es, content_es, meta_description_es)
    values (${SLUG}, ${row.title}, ${row.excerpt}, ${content}, ${imageUrl}, 'community-guides', ${JSON.stringify(tags)}::jsonb, ${JSON.stringify(sources)}::jsonb, ${publish ? "published" : "draft"},
      ${publish ? new Date() : null}, 'Lompoc Locals Team', ${row.meta}, ${row.titleEs}, ${row.excerptEs}, ${contentEs}, ${row.metaEs}) returning id`
  console.log("inserted", r.id, publish ? "PUBLISHED" : "draft", imageUrl)
}

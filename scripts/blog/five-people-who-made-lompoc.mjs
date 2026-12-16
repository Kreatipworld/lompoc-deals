// Story: the five people who made Lompoc (companion to the Dec 14 2026 History Channel video). Facts and sources = the video's
// notes (content/social/video/out/history-five-dec14-v2/notes.txt, two sources per claim). Graphics = the video's own engraved-style
// illustrations (GPT Image, labeled artist's impression) + W. Atlee Burpee's real photograph c. 1900 (PD-US). No owner names.
// Draft: node --env-file=.env.local scripts/blog/five-people-who-made-lompoc.mjs   Publish: PUBLISH=1 node --env-file=.env.local scripts/blog/five-people-who-made-lompoc.mjs
import { readFileSync } from "node:fs"
import { put } from "@vercel/blob"
import { neon } from "@neondatabase/serverless"
const sql = neon(process.env.DATABASE_URL)
const SLUG = "five-people-who-made-lompoc"
const DIR = "content/social/video/out/history-five-dec14-v2/web"
const COVER = "content/blog/covers/five-people-who-made-lompoc.jpg"
const REEL = "https://www.instagram.com/reel/Dg8RPFZBWqe/"
const [existing] = await sql`select id, image_url, content from blog_posts where slug = ${SLUG}`
// upload the figures once (reuse the urls already in the stored content when re-running)
const want = ["scene-0", "scene-1", "scene-2", "scene-3", "scene-4", "scene-5", "portrait-1", "portrait-2", "portrait-3", "portrait-4-photo", "portrait-5"]
const urls = {}
for (const k of want) {
  const m = existing?.content?.match(new RegExp(`https://[^"]+/blog/five-people-${k}-[^"]+\\.jpg`))
  urls[k] = m ? m[0] : (await put(`blog/five-people-${k}.jpg`, readFileSync(`${DIR}/${k}.jpg`), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url
}
const imageUrl = existing?.image_url ?? (await put("blog/five-people-who-made-lompoc-cover.jpg", readFileSync(COVER), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url
const fig = (k, cap) => `<figure><img src="${urls[k]}" alt="${cap.replace(/"/g, "&quot;")}" loading="lazy"><figcaption>${cap}</figcaption></figure>`
const AI = "Artist's impression (illustration, Lompoc Locals)"; const AI_ES = "Impresión artística (ilustración, Lompoc Locals)"

const content = `<p>Every town has a short list of people without whom it would be a different place. For Lompoc the list runs from a Franciscan who moved a mission after an earthquake to a farmer's widow who left the town a park. We put five of them in a <a href="${REEL}" rel="nofollow">short video</a> this week; this is the longer version, with the dates and the sources.</p>
<p>One honest note first: no photograph or authenticated portrait exists for four of the five. The portraits below are illustrations in the style of a 19th-century engraving and are labeled as such. The one real photograph is W. Atlee Burpee's.</p>
${fig("scene-0", "The Lompoc Valley before the town: oaks, the river and the mission. " + AI)}

<h2>1813 · Father Mariano Payeras moves the mission</h2>
${fig("portrait-1", "Father Mariano Payeras (1769–1823). " + AI)}
<p>Mariano Payeras was born in Mallorca in 1769 and served at Mission La Purísima from 1804 until his death in 1823. On December 21, 1812, an earthquake wrecked the original mission near today's Lompoc. Rather than rebuild on the same ground, Payeras re-established it on April 23, 1813 at La Cañada de los Berros, the site you can visit today at La Purísima Mission State Historic Park. From 1815 he was also Father-President of all the California missions. He is buried at La Purísima.</p>
${fig("scene-1", "Rebuilding La Purísima at its new site, 1813. " + AI)}

<h2>1824 · Pacomio leads the revolt</h2>
${fig("portrait-2", "Pacomio (José Pacomio Poqui, born about 1794). " + AI)}
<p>Pacomio was Chumash, born around 1794, baptized José at La Purísima in 1803 and trained there as a carpenter. In February 1824, when the Chumash rose against mission rule, he took command of about 400 people at La Purísima and held the mission until Mexican troops retook it on March 16. He was sentenced to ten years; by 1836 he was serving as a police commissioner in Monterey. His death date is disputed, so we do not state one. Lompoc's history does not start with the town, and his name belongs on this list.</p>
${fig("scene-2", "La Purísima during the Chumash revolt of 1824. " + AI)}

<h2>1874 · William Wallace Broughton founds the colony</h2>
${fig("portrait-3", "William Wallace Broughton. " + AI)}
<p>Broughton was a newspaperman and lawyer from Santa Cruz who led the temperance colony that bought the valley land and laid out the town. The Lompoc Land Company was formed in August 1874, and on April 10, 1875 he printed the first issue of the Lompoc Record, which is still publishing. The "no saloons" rule did not last, but the street grid, the lots and the newspaper did.</p>
${fig("scene-3", "The first Lompoc Record, 1875. " + AI)}

<h2>1909 · W. Atlee Burpee plants the Valley of Flowers</h2>
${fig("portrait-4-photo", "W. Atlee Burpee, photograph c. 1900 (public domain).")}
<p>The Philadelphia seedsman bought 40 acres in Lompoc in 1908 and set up Floradale Farm in 1909 to grow sweet peas. The climate did the rest: other seed companies followed, and for most of the 20th century Lompoc's fields grew a large share of the world's flower seed. The flower fields people drive out to photograph every spring go back to that one farm. We wrote more about that chapter in <a href="/blog/lompoc-flower-fields-seed-capital">Lompoc's Flower Fields: The Seed Capital of the World</a>.</p>
${fig("scene-4", "Sweet peas at Floradale Farm. " + AI)}

<h2>1910 · Mary Ryon leaves the town a park</h2>
${fig("portrait-5", "Mary Ryon. " + AI)}
<p>Mary Ryon and her husband Harry came to Lompoc in 1874, the colony's first year, and farmed here. In her will she left 7.5 acres to the town as "Ryon Memorial Park"; the city received the land in 1910. Later purchases grew it to the 22.5 acres of Ryon Park today, the place where Lompoc holds its concerts, its markets and a good share of its birthday parties. Most people in the park have never heard her name, which is exactly why it is here.</p>
${fig("scene-5", "Mary Ryon on the farm she worked from 1874. " + AI)}

<h2>Who we left out, and why</h2>
<p>General Hoyt Vandenberg gave the base its name but never lived in the valley. W.C. Fields visited. The five above all shaped the ground Lompoc stands on. Who would you add? Tell us in the comments on the <a href="${REEL}" rel="nofollow">video</a>. For the longer arc, see <a href="/blog/history-of-lompoc-california">The History of Lompoc, California</a> and <a href="/blog/la-purisima-mission-lompoc">La Purísima Mission: Lompoc's Most Historic Landmark</a>.</p>

<h2>The people building it now</h2>
<p>The video ended with the members building Lompoc today, so this story does too: <a href="/biz/live-love-dance-productions">Live &amp; Love Dance Productions</a>, new on Lompoc Locals this week; <a href="/biz/empire-real-estate-group-maressa-the-realtor">Maressa the Realtor</a>, Empire Real Estate Group; and <a href="/biz/arthur-a-wise-inc">Arthur A. Wise, Inc.</a> Every member page is a small piece of the same map.</p>

<div class="not-prose my-8 rounded-2xl border border-primary/20 bg-accent p-6">
<p class="text-lg font-bold text-accent-foreground">More Lompoc, every Monday</p>
<p class="mt-1 text-sm text-accent-foreground/85">One email a week with the events, the new places and the stories like this one. Free, no spam, unsubscribe anytime.</p>
<p class="mt-3"><a href="/subscribe" class="inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground no-underline">Get the Monday email →</a></p>
</div>
<div class="sources"><p>Sources: Wikipedia, <a href="https://en.wikipedia.org/wiki/Mariano_Payeras" rel="nofollow">Mariano Payeras</a>, <a href="https://en.wikipedia.org/wiki/Mission_La_Pur%C3%ADsima_Concepci%C3%B3n" rel="nofollow">Mission La Purísima</a>, <a href="https://en.wikipedia.org/wiki/Chumash_revolt_of_1824" rel="nofollow">Chumash revolt of 1824</a> and <a href="https://en.wikipedia.org/wiki/Lompoc_Record" rel="nofollow">Lompoc Record</a> · <a href="https://www.parks.ca.gov/?page_id=598" rel="nofollow">California State Parks, La Purísima Mission SHP</a> · Santa Maria Sun, "Hidden history" (Pacomio) · <a href="https://www.lompochistory.org/" rel="nofollow">Lompoc Valley Historical Society</a> · Lompoc Record archive articles on the temperance colony, the seed industry and the Ryon Park arches · Smithsonian Gardens, W. Atlee Burpee &amp; Co. records · <a href="https://www.cityoflompoc.com/" rel="nofollow">City of Lompoc</a>, Ryon Park. Burpee photograph: Wikimedia Commons, public domain. Other portraits and scenes: illustrations by Lompoc Locals, not historical images.</p></div>`

const contentEs = `<p>Cada pueblo tiene una lista corta de personas sin las cuales sería otro lugar. La de Lompoc va de un franciscano que movió una misión después de un terremoto a la viuda de un agricultor que le dejó al pueblo un parque. Esta semana pusimos a cinco de ellos en un <a href="${REEL}" rel="nofollow">video corto</a>; esta es la versión larga, con fechas y fuentes.</p>
<p>Una aclaración honesta primero: de cuatro de los cinco no existe fotografía ni retrato autenticado. Los retratos de abajo son ilustraciones al estilo de un grabado del siglo XIX y están marcados así. La única fotografía real es la de W. Atlee Burpee.</p>
${fig("scene-0", "El valle de Lompoc antes del pueblo: robles, el río y la misión. " + AI_ES)}

<h2>1813 · El padre Mariano Payeras mueve la misión</h2>
${fig("portrait-1", "Padre Mariano Payeras (1769–1823). " + AI_ES)}
<p>Mariano Payeras nació en Mallorca en 1769 y sirvió en la Misión La Purísima de 1804 hasta su muerte en 1823. El 21 de diciembre de 1812 un terremoto destruyó la misión original, cerca del Lompoc de hoy. En vez de reconstruir en el mismo sitio, Payeras la volvió a fundar el 23 de abril de 1813 en La Cañada de los Berros, el lugar que hoy se visita en el Parque Histórico Estatal Misión La Purísima. Desde 1815 fue además padre presidente de todas las misiones de California. Está enterrado en La Purísima.</p>
${fig("scene-1", "La reconstrucción de La Purísima en su nuevo sitio, 1813. " + AI_ES)}

<h2>1824 · Pacomio encabeza la rebelión</h2>
${fig("portrait-2", "Pacomio (José Pacomio Poqui, nacido hacia 1794). " + AI_ES)}
<p>Pacomio era chumash, nacido hacia 1794, bautizado como José en La Purísima en 1803 y formado ahí como carpintero. En febrero de 1824, cuando los chumash se levantaron contra el régimen de las misiones, tomó el mando de unas 400 personas en La Purísima y sostuvo la misión hasta que las tropas mexicanas la retomaron el 16 de marzo. Fue condenado a diez años; para 1836 era comisario de policía en Monterey. La fecha de su muerte está en disputa, así que no la damos. La historia de Lompoc no empieza con el pueblo, y su nombre pertenece a esta lista.</p>
${fig("scene-2", "La Purísima durante la rebelión chumash de 1824. " + AI_ES)}

<h2>1874 · William Wallace Broughton funda la colonia</h2>
${fig("portrait-3", "William Wallace Broughton. " + AI_ES)}
<p>Broughton era periodista y abogado de Santa Cruz, y encabezó la colonia de templanza que compró las tierras del valle y trazó el pueblo. La Lompoc Land Company se formó en agosto de 1874, y el 10 de abril de 1875 imprimió el primer número del Lompoc Record, que sigue publicándose. La regla de "sin cantinas" no duró, pero la cuadrícula de calles, los lotes y el periódico sí.</p>
${fig("scene-3", "El primer Lompoc Record, 1875. " + AI_ES)}

<h2>1909 · W. Atlee Burpee siembra el Valle de las Flores</h2>
${fig("portrait-4-photo", "W. Atlee Burpee, fotografía de hacia 1900 (dominio público).")}
<p>El semillero de Filadelfia compró 40 acres en Lompoc en 1908 y montó Floradale Farm en 1909 para cultivar chícharos de olor. El clima hizo el resto: siguieron otras compañías de semillas, y durante casi todo el siglo XX los campos de Lompoc produjeron buena parte de la semilla de flor del mundo. Los campos de flores que la gente viene a fotografiar cada primavera nacen de esa granja. Contamos más de ese capítulo en <a href="/es/blog/lompoc-flower-fields-seed-capital">Los campos de flores de Lompoc</a>.</p>
${fig("scene-4", "Chícharos de olor en Floradale Farm. " + AI_ES)}

<h2>1910 · Mary Ryon le deja un parque al pueblo</h2>
${fig("portrait-5", "Mary Ryon. " + AI_ES)}
<p>Mary Ryon y su esposo Harry llegaron a Lompoc en 1874, el primer año de la colonia, y cultivaron aquí. En su testamento dejó 7.5 acres al pueblo como "Ryon Memorial Park"; la ciudad recibió el terreno en 1910. Compras posteriores lo llevaron a los 22.5 acres del Ryon Park de hoy, donde Lompoc hace sus conciertos, sus mercados y buena parte de sus fiestas de cumpleaños. Casi nadie en el parque ha oído su nombre, y justo por eso está aquí.</p>
${fig("scene-5", "Mary Ryon en la granja que trabajó desde 1874. " + AI_ES)}

<h2>A quién dejamos fuera, y por qué</h2>
<p>El general Hoyt Vandenberg le dio nombre a la base, pero nunca vivió en el valle. W.C. Fields solo vino de visita. Los cinco de arriba formaron el suelo que pisa Lompoc. ¿A quién agregarías? Dinos en los comentarios del <a href="${REEL}" rel="nofollow">video</a>. Para el arco completo, lee <a href="/es/blog/history-of-lompoc-california">La historia de Lompoc, California</a> y <a href="/es/blog/la-purisima-mission-lompoc">La Misión La Purísima</a>.</p>

<h2>Quienes lo construyen ahora</h2>
<p>El video terminó con los miembros que construyen Lompoc hoy, y esta historia también: <a href="/es/biz/live-love-dance-productions">Live &amp; Love Dance Productions</a>, nuevos en Lompoc Locals esta semana; <a href="/es/biz/empire-real-estate-group-maressa-the-realtor">Maressa the Realtor</a>, Empire Real Estate Group; y <a href="/es/biz/arthur-a-wise-inc">Arthur A. Wise, Inc.</a> Cada página de miembro es una pieza del mismo mapa.</p>

<div class="not-prose my-8 rounded-2xl border border-primary/20 bg-accent p-6">
<p class="text-lg font-bold text-accent-foreground">Más Lompoc, cada lunes</p>
<p class="mt-1 text-sm text-accent-foreground/85">Un correo por semana con los eventos, los lugares nuevos y historias como esta. Gratis, sin spam, cancela cuando quieras.</p>
<p class="mt-3"><a href="/es/subscribe" class="inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground no-underline">Quiero el correo del lunes →</a></p>
</div>
<div class="sources"><p>Fuentes: Wikipedia, <a href="https://en.wikipedia.org/wiki/Mariano_Payeras" rel="nofollow">Mariano Payeras</a>, <a href="https://en.wikipedia.org/wiki/Mission_La_Pur%C3%ADsima_Concepci%C3%B3n" rel="nofollow">Misión La Purísima</a>, <a href="https://en.wikipedia.org/wiki/Chumash_revolt_of_1824" rel="nofollow">Rebelión chumash de 1824</a> y <a href="https://en.wikipedia.org/wiki/Lompoc_Record" rel="nofollow">Lompoc Record</a> · <a href="https://www.parks.ca.gov/?page_id=598" rel="nofollow">California State Parks, La Purísima Mission SHP</a> · Santa Maria Sun, "Hidden history" (Pacomio) · <a href="https://www.lompochistory.org/" rel="nofollow">Lompoc Valley Historical Society</a> · artículos de archivo del Lompoc Record sobre la colonia de templanza, la industria de semillas y los arcos de Ryon Park · Smithsonian Gardens, archivo de W. Atlee Burpee &amp; Co. · <a href="https://www.cityoflompoc.com/" rel="nofollow">Ciudad de Lompoc</a>, Ryon Park. Fotografía de Burpee: Wikimedia Commons, dominio público. Los demás retratos y escenas son ilustraciones de Lompoc Locals, no imágenes históricas.</p></div>`

const row = {
  title: "Five People Who Made Lompoc: Payeras, Pacomio, Broughton, Burpee and Mary Ryon",
  excerpt: "A friar who moved a mission, a Chumash carpenter who led a revolt, the newspaperman who founded the colony, the seedsman who planted the Valley of Flowers and the farmer who left the town Ryon Park. Five dates, with sources.",
  titleEs: "Cinco personas que hicieron Lompoc: Payeras, Pacomio, Broughton, Burpee y Mary Ryon",
  excerptEs: "Un fraile que movió una misión, un carpintero chumash que encabezó una rebelión, el periodista que fundó la colonia, el semillero que sembró el Valle de las Flores y la agricultora que le dejó al pueblo el Ryon Park. Cinco fechas, con fuentes.",
  meta: "Lompoc history in five people: Father Mariano Payeras (1813), Pacomio and the 1824 revolt, William Wallace Broughton and the 1874 temperance colony, W. Atlee Burpee's Floradale Farm (1909) and Mary Ryon's park (1910). Dates, facts and sources.",
  metaEs: "La historia de Lompoc en cinco personas: el padre Mariano Payeras (1813), Pacomio y la rebelión de 1824, William Wallace Broughton y la colonia de 1874, Floradale Farm de W. Atlee Burpee (1909) y el parque de Mary Ryon (1910). Fechas, hechos y fuentes.",
}
const tags = ["history", "la purisima", "chumash", "lompoc record", "flower fields", "ryon park", "people", "video"]
const sources = [
  { name: "Wikipedia: Mariano Payeras", url: "https://en.wikipedia.org/wiki/Mariano_Payeras", kind: "outlet" },
  { name: "Wikipedia: Chumash revolt of 1824", url: "https://en.wikipedia.org/wiki/Chumash_revolt_of_1824", kind: "outlet" },
  { name: "Wikipedia: Lompoc Record", url: "https://en.wikipedia.org/wiki/Lompoc_Record", kind: "outlet" },
  { name: "California State Parks: La Purísima Mission SHP", url: "https://www.parks.ca.gov/?page_id=598", kind: "primary" },
  { name: "Lompoc Valley Historical Society", url: "https://www.lompochistory.org/", kind: "primary" },
  { name: "City of Lompoc (Ryon Park)", url: "https://www.cityoflompoc.com/", kind: "primary" },
]
const publish = process.env.PUBLISH === "1"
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

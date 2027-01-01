// Story: Lompoc's rough New Year's morning, Jan 1 2027: power out around Ocean Ave & 7th St, traffic signals out on North H St, a power pole
// down on a home at A & Pine overnight; power back on by late morning (Lompoc Locals on the ground). Plus a Lompoc Locals update: three homes
// from Maressa the Realtor (Empire Real Estate Group) on Lompoc Locals Homes. Companion to the Jan 1 2027 "Power's back" video.
// Plan + caption: content/social/video/out/power-out-jan1/caption.txt. Graphics = frames of the video itself
// (satellite © Mapbox © OpenStreetMap © Maxar; member photos + logos from each member's Lompoc Locals page; no news-outlet photos).
// Facts: KSBY, Jan 1 2027 (power outage story + overnight tornado warning/forecast story). Power back on = Lompoc Locals on the ground, 9:27 AM PT
// (no restore time or customer count: not sourced). NWS alerts: api.weather.gov/alerts/active?point=34.64,-120.46, read Jan 1 2027 ~9:20 AM PT.
// Homes: property_listings 60 (312 Alamo, $1,150,000, 5 bd/4 ba), 59 (1317 N V St #145, $275,000, 3 bd/2 ba), 54 (1024 Armstrong, $585,000, pending), biz 675.
// UPDATES the live news post (blog_posts id 302, slug lompoc-power-outage-new-years-morning-2027, first written by scripts/news/power-outage-2027-01-01.mjs):
// richer EN/ES content with video frames + homes update + video links, cover image_url, merged sources/tags. Never inserts; keeps title, excerpt,
// meta, status and published_at as they are.
// Check only (no uploads, no writes; one read to confirm the row): DRY=1 node --env-file=.env.local scripts/blog/lompoc-power-outage-new-years-2027.mjs
// Apply: node --env-file=.env.local scripts/blog/lompoc-power-outage-new-years-2027.mjs   (video links: IG_URL / FB_URL / TT_URL env)
import { readFileSync } from "node:fs"
import { put } from "@vercel/blob"
import { neon } from "@neondatabase/serverless"
const dry = process.env.DRY === "1"
const sql = neon(process.env.DATABASE_URL)
const SLUG = "lompoc-power-outage-new-years-morning-2027"
const ID = 302
const DIR = "content/social/video/out/power-out-jan1/web"
const COVER = "content/blog/covers/lompoc-power-outage-new-years-2027.jpg"
const IG = process.env.IG_URL || ""
const FB = process.env.FB_URL || ""
const TT = process.env.TT_URL || ""
const SRC = "?src=blog-power-outage-2027"
const [existing] = await sql`select id, slug, status, image_url, content, tags, sources from blog_posts where id = ${ID} and slug = ${SLUG}`
if (!existing) throw new Error(`blog_posts ${ID} / ${SLUG} not found: refusing to insert a second post`)
const want = ["ocean", "signals", "pole", "back", "safe", "m1", "m2", "homes", "end"]
const urls = {}
for (const k of want) {
  readFileSync(`${DIR}/${k}.jpg`)
  const m = existing?.content?.match(new RegExp(`https://[^"]+/blog/pwr2027-${k}-[^"]+\\.jpg`))
  urls[k] = dry ? `https://example.invalid/blog/pwr2027-${k}.jpg` : m ? m[0] : (await put(`blog/pwr2027-${k}.jpg`, readFileSync(`${DIR}/${k}.jpg`), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url
}
readFileSync(COVER)
const imageUrl = dry ? existing.image_url ?? "https://example.invalid/cover.jpg" : existing.image_url ?? (await put("blog/lompoc-power-outage-new-years-2027-cover.jpg", readFileSync(COVER), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url
const fig = (k, cap) => `<figure><img src="${urls[k]}" alt="${cap.replace(/"/g, "&quot;")}" loading="lazy"><figcaption>${cap}</figcaption></figure>`
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`
const faqHtml = (title, qa) => `<h2>${title}</h2>` + qa.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join("")
const faqLd = (qa) => ({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: qa.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a.replace(/<[^>]+>/g, "") } })) })
const vids = (label) => [IG && `<a href="${IG}" rel="nofollow">Instagram</a>`, FB && `<a href="${FB}" rel="nofollow">Facebook</a>`, TT && `<a href="${TT}" rel="nofollow">TikTok</a>`].filter(Boolean).join(" · ") || label
const KSBY1 = "https://www.ksby.com/lompoc-valley/power-outage-affects-businesses-traffic-lights-in-lompoc"
const KSBY2 = "https://ksby.com/weather/todays-forecast/tornado-warning-severe-thunderstorms-flash-flooding-tornado-watch"
const NWS = "https://forecast.weather.gov/MapClick.php?lat=34.64&lon=-120.46"

const qa = [
  ["Is the power back on in Lompoc?", "Yes. Power was back on by late morning on New Year's Day, according to Lompoc Locals on the ground. No official restore time or count of affected homes was given."],
  ["What caused the Lompoc power outage on New Year's Day?", "It is not confirmed. A large power pole came down on a home at A and Pine streets overnight, but a city spokesperson told KSBY it was unclear whether the pole caused the outage."],
  ["What should I do if I see a downed power line?", "Stay clear of it and keep others away. Treat any dark traffic signal as a four-way stop."],
  ["Are there still weather alerts in Lompoc?", "On Jan 1 2027 the National Weather Service had a Flood Watch until 4 AM Saturday, a Coastal Flood Advisory until 9 AM Saturday and a High Surf Warning until 2 PM Saturday. Check weather.gov for the latest."],
]
const qaEs = [
  ["¿Ya regresó la luz en Lompoc?", "Sí. La luz regresó antes del mediodía del Día de Año Nuevo, según Lompoc Locals en el lugar. No se dio una hora oficial de restablecimiento ni el número de casas afectadas."],
  ["¿Qué causó el apagón en Lompoc el Día de Año Nuevo?", "No está confirmado. Un poste de luz grande cayó sobre una casa en las calles A y Pine durante la noche, pero un vocero de la ciudad le dijo a KSBY que no estaba claro si el poste causó el apagón."],
  ["¿Qué hago si veo un cable de luz caído?", "Mantente lejos y aleja a los demás. Trata cualquier semáforo apagado como un alto en los cuatro sentidos."],
  ["¿Sigue habiendo alertas del clima en Lompoc?", "El 1 de enero de 2027 el Servicio Meteorológico Nacional tenía una Vigilancia de Inundación hasta las 4 AM del sábado, un Aviso de Inundación Costera hasta las 9 AM del sábado y una Advertencia de Oleaje Alto hasta las 2 PM del sábado. Revisa weather.gov para lo más reciente."],
]

const lead = (es) => `<div class="not-prose my-8 rounded-2xl border border-primary/20 bg-accent p-6">
<p class="text-lg font-bold text-accent-foreground">${es ? "Las noticias de Lompoc en tu correo" : "Lompoc's news in your inbox"}</p>
<p class="mt-1 text-sm text-accent-foreground/85">${es ? "Un correo por semana con las noticias, los eventos y los lugares nuevos del pueblo. Sin spam, cancela cuando quieras." : "One email a week with the news, the events and the new places in town. No spam, unsubscribe anytime."}</p>
<p class="mt-3"><a href="${es ? "/es" : ""}/subscribe${SRC}" class="inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground no-underline">${es ? "Quiero el correo →" : "Get the email →"}</a></p>
<p class="mt-3 text-sm text-accent-foreground/85">${es ? "¿Tienes un negocio en Lompoc?" : "Own a business in Lompoc?"} <a href="${es ? "/es" : ""}/for-businesses${SRC}" class="font-semibold">${es ? "Ponlo en Lompoc Locals" : "List it on Lompoc Locals"}</a>.</p>
</div>`

const srcLinks = `<a href="${KSBY1}" rel="nofollow">KSBY, Power outage affects businesses, traffic lights in Lompoc</a> · <a href="${KSBY2}" rel="nofollow">KSBY, Tornado warning, severe thunderstorms and flash flooding</a> · <a href="${NWS}" rel="nofollow">National Weather Service, Lompoc</a>`

const content = `<p>Lompoc started 2027 in the dark. Power went out in parts of town on New Year's morning, traffic signals went dark on North H Street, and overnight a power pole came down on a home at A and Pine. The good news: <strong>power was back on by late morning, according to Lompoc Locals on the ground.</strong> Our short video is ${vids("on our socials")}; here is the whole story, with the sources.</p>

<h2>Power out around Ocean and 7th</h2>
${fig("ocean", "From our video: Ocean Ave & 7th St. Satellite © Mapbox © OpenStreetMap © Maxar.")}
<p>By 7:30 AM on New Year's Day, power was out around Ocean Avenue and 7th Street, <a href="${KSBY1}" rel="nofollow">KSBY reported</a>. The number of residents affected was not immediately known.</p>

<h2>Signals dark on North H Street</h2>
${fig("signals", "From our video: traffic signals out on North H Street.")}
<p>Traffic signals were out along North H Street, and some businesses along H Street went dark, with at least one closed, according to KSBY.</p>

<h2>A pole down on a home at A and Pine</h2>
${fig("pole", "From our video: a power pole came down on a home at A & Pine streets overnight.")}
<p>A large power pole came down on a home along A and Pine streets sometime overnight. A city spokesperson told KSBY it was unclear whether the downed pole caused the outage. The City of Lompoc posted shortly before 9 AM that it was aware of the outages and working to restore power.</p>
<p>It was a rough night across the county: the National Weather Service issued a tornado warning in Santa Barbara County from 3:20 to 4:15 AM, and <a href="${KSBY2}" rel="nofollow">KSBY</a> had reports of power lines down near Lompoc.</p>

<h2>Power's back</h2>
${fig("back", "From our video: the lights came back on later that morning.")}
<p>By late morning, the lights were back on, according to Lompoc Locals on the ground. No official restore time was given.</p>

<h2>Stay safe</h2>
${fig("safe", "From our video: see a downed line? Stay clear and call the city.")}
<p><strong>See a downed line? Stay clear and call the city</strong>, and keep kids and pets away. If a traffic signal is dark, treat it as a four-way stop. We are still under weather alerts into Saturday: the National Weather Service has a Flood Watch until 4 AM, a Coastal Flood Advisory until 9 AM and a High Surf Warning until 2 PM. Check <a href="${NWS}" rel="nofollow">weather.gov</a> before you head out, and see our <a href="/blog/storm-through-new-years-lompoc-2026${SRC}">storm story</a>.</p>

<h2>Storm damage at home?</h2>
<p>Downed lines are a job for the city. For storm damage around the house or a backed-up drain, these Lompoc Locals members can help.</p>
${fig("m1", "Arthur A. Wise, Inc. Photo: Arthur A. Wise, Inc.")}
<p><a href="/biz/arthur-a-wise-inc${SRC}">Arthur A. Wise, Inc.</a> · A general and plumbing contractor serving the Central Coast: general repairs, kitchen and bath remodels.</p>
${fig("m2", "Wm Rieck Plumbing Co, 801 E Chestnut Ave. Photo: Wm Rieck Plumbing Co.")}
<p><a href="/biz/wm-rieck-plumbing-co${SRC}">Wm Rieck Plumbing Co</a> · Family-run in Lompoc since 1959: repairs, water heaters, sewer and drain service.</p>

<h2>Lompoc Locals update: three homes from Maressa the Realtor</h2>
${fig("homes", "From our video: three homes from Maressa the Realtor on Lompoc Locals Homes. Satellite © Mapbox © OpenStreetMap © Maxar.")}
<p>On <a href="/homes${SRC}">Lompoc Locals Homes</a>: three homes from <a href="/biz/empire-real-estate-group-maressa-the-realtor${SRC}">Maressa the Realtor</a>, Empire Real Estate Group.</p>
<ul>
<li><strong>312 Alamo</strong> · $1,150,000 · 5 bed, 4 bath</li>
<li><strong>1317 N V St #145</strong> · $275,000 · 3 bed, 2 bath</li>
<li><strong>1024 Armstrong</strong> · $585,000 · 3 bed, 2 bath · pending</li>
</ul>
<p>See all of them, with details and how to reach Maressa, at <a href="/homes${SRC}">lompoclocals.com/homes</a>.</p>
${fig("end", "Lompoc Locals. All of Lompoc, in one place.")}

${faqHtml("Quick answers", qa)}${ld(faqLd(qa))}
${lead(false)}
<div class="sources"><p>Sources: ${srcLinks}. Power restored: Lompoc Locals on the ground, Jan 1, 2027. Satellite imagery © Mapbox © OpenStreetMap © Maxar. Member photos and logos from each member's Lompoc Locals page; listings from Lompoc Locals Homes.</p></div>`

const contentEs = `<p>Lompoc empezó 2027 a oscuras. Se fue la luz en partes del pueblo la mañana de Año Nuevo, los semáforos se apagaron en la calle North H y durante la noche un poste de luz cayó sobre una casa en A y Pine. La buena noticia: <strong>la luz regresó antes del mediodía, según Lompoc Locals en el lugar.</strong> Nuestro video corto está ${vids("en nuestras redes")}; aquí está la historia completa, con las fuentes.</p>

<h2>Sin luz cerca de Ocean y la 7</h2>
${fig("ocean", "De nuestro video: Ocean Ave y la calle 7. Satélite © Mapbox © OpenStreetMap © Maxar.")}
<p>A las 7:30 AM del Día de Año Nuevo no había luz cerca de Ocean Avenue y la calle 7, <a href="${KSBY1}" rel="nofollow">reportó KSBY</a>. No se sabía de inmediato cuántos residentes estaban afectados.</p>

<h2>Semáforos apagados en la calle North H</h2>
${fig("signals", "De nuestro video: semáforos apagados en la calle North H.")}
<p>Los semáforos estaban apagados en la calle North H, y algunos negocios de la calle H se quedaron sin luz, y al menos uno cerró, según KSBY.</p>

<h2>Un poste caído sobre una casa en A y Pine</h2>
${fig("pole", "De nuestro video: un poste de luz cayó sobre una casa en las calles A y Pine durante la noche.")}
<p>Un poste de luz grande cayó sobre una casa en las calles A y Pine en algún momento de la noche. Un vocero de la ciudad le dijo a KSBY que no estaba claro si el poste causó el apagón. La Ciudad de Lompoc publicó poco antes de las 9 AM que sabía de los apagones y que estaba trabajando para restablecer la luz.</p>
<p>Fue una noche difícil en el condado: el Servicio Meteorológico Nacional emitió una advertencia de tornado en el condado de Santa Bárbara de 3:20 a 4:15 AM, y <a href="${KSBY2}" rel="nofollow">KSBY</a> tuvo reportes de cables caídos cerca de Lompoc.</p>

<h2>Regresó la luz</h2>
${fig("back", "De nuestro video: la luz regresó más tarde esa mañana.")}
<p>Antes del mediodía la luz ya había regresado, según Lompoc Locals en el lugar. No se dio una hora oficial.</p>

<h2>Cuídate</h2>
${fig("safe", "De nuestro video: ¿ves un cable caído? Mantente lejos y llama a la ciudad.")}
<p><strong>¿Ves un cable caído? Mantente lejos y llama a la ciudad</strong>, y aleja a los niños y a las mascotas. Si un semáforo está apagado, trátalo como un alto en los cuatro sentidos. Seguimos con alertas del clima hasta el sábado: el Servicio Meteorológico Nacional tiene una Vigilancia de Inundación hasta las 4 AM, un Aviso de Inundación Costera hasta las 9 AM y una Advertencia de Oleaje Alto hasta las 2 PM. Revisa <a href="${NWS}" rel="nofollow">weather.gov</a> antes de salir y lee nuestra <a href="/es/blog/storm-through-new-years-lompoc-2026${SRC}">nota de la tormenta</a>.</p>

<h2>¿Daños por la tormenta en casa?</h2>
<p>Los cables caídos le tocan a la ciudad. Para daños de la tormenta en la casa o un drenaje tapado, estos miembros de Lompoc Locals pueden ayudar.</p>
${fig("m1", "Arthur A. Wise, Inc. Foto: Arthur A. Wise, Inc.")}
<p><a href="/es/biz/arthur-a-wise-inc${SRC}">Arthur A. Wise, Inc.</a> · Contratista general y de plomería en la Costa Central: reparaciones generales y remodelación de cocinas y baños.</p>
${fig("m2", "Wm Rieck Plumbing Co, 801 E Chestnut Ave. Foto: Wm Rieck Plumbing Co.")}
<p><a href="/es/biz/wm-rieck-plumbing-co${SRC}">Wm Rieck Plumbing Co</a> · Negocio familiar en Lompoc desde 1959: reparaciones, calentadores de agua, drenaje y alcantarillado.</p>

<h2>Novedad en Lompoc Locals: tres casas de Maressa the Realtor</h2>
${fig("homes", "De nuestro video: tres casas de Maressa the Realtor en Lompoc Locals Homes. Satélite © Mapbox © OpenStreetMap © Maxar.")}
<p>En <a href="/es/homes${SRC}">Lompoc Locals Homes</a>: tres casas de <a href="/es/biz/empire-real-estate-group-maressa-the-realtor${SRC}">Maressa the Realtor</a>, Empire Real Estate Group.</p>
<ul>
<li><strong>312 Alamo</strong> · $1,150,000 · 5 recámaras, 4 baños</li>
<li><strong>1317 N V St #145</strong> · $275,000 · 3 recámaras, 2 baños</li>
<li><strong>1024 Armstrong</strong> · $585,000 · 3 recámaras, 2 baños · pendiente</li>
</ul>
<p>Velas todas, con detalles y cómo contactar a Maressa, en <a href="/es/homes${SRC}">lompoclocals.com/homes</a>.</p>
${fig("end", "Lompoc Locals. Todo Lompoc en un solo lugar.")}

${faqHtml("Respuestas rápidas", qaEs)}${ld(faqLd(qaEs))}
${lead(true)}
<div class="sources"><p>Fuentes: ${srcLinks}. Luz restablecida: Lompoc Locals en el lugar, 1 de enero de 2027. Imágenes satelitales © Mapbox © OpenStreetMap © Maxar. Fotos y logos de cada miembro, de su página en Lompoc Locals; casas de Lompoc Locals Homes.</p></div>`

const row = {
  title: "Lompoc's Rough New Year's Morning: Power Out, a Pole Down, and the Lights Back On",
  excerpt: "Power went out around Ocean Ave & 7th St, signals went dark on North H and a power pole came down on a home at A & Pine. By late morning the lights were back on. Plus three homes from Maressa the Realtor.",
  titleEs: "La difícil mañana de Año Nuevo en Lompoc: apagón, un poste caído y la luz de regreso",
  excerptEs: "Se fue la luz cerca de Ocean Ave y la calle 7, los semáforos se apagaron en North H y un poste cayó sobre una casa en A y Pine. Antes del mediodía la luz regresó. Además, tres casas de Maressa the Realtor.",
  meta: "Lompoc power outage, Jan 1 2027: Ocean & 7th, North H signals, a pole down at A & Pine; power back on by late morning. Safety tips and sources.",
  metaEs: "Apagón en Lompoc, 1 de enero de 2027: Ocean y la 7, semáforos de North H, un poste caído en A y Pine; la luz regresó antes del mediodía. Consejos y fuentes.",
}
const tags = [...new Set([...(existing.tags || []), "power outage", "new year", "2027", "safety", "homes", "maressa the realtor", "members", "video"])]
const addSources = [
  { name: "KSBY: Power outage affects businesses, traffic lights in Lompoc (Jan 1, 2027)", url: KSBY1, kind: "news" },
  { name: "KSBY: Tornado warning, severe thunderstorms, flash flooding, tornado watch (Jan 1, 2027)", url: KSBY2, kind: "news" },
  { name: "National Weather Service: active alerts for Lompoc (Jan 1, 2027)", url: NWS, kind: "primary" },
  { name: "Lompoc Locals on the ground: power back on (Jan 1, 2027)", url: "https://www.lompoclocals.com/news", kind: "primary" },
]
const have = new Set((existing.sources || []).map((x) => x.url.replace(/\/$/, "")))
const sources = [...(existing.sources || []), ...addSources.filter((x) => !have.has(x.url.replace(/\/$/, "")) && !(x.url.includes("weather.gov") && [...have].some((u) => u.includes("weather.gov"))))]
if (dry) {
  console.log("DRY ok: will UPDATE", existing.id, existing.slug, "(" + existing.status + ") | EN", content.length, "chars | ES", contentEs.length, "chars | images", want.join(","),
    "| cover", existing.image_url ? "kept" : "new upload", "| tags", tags.length, "| sources", sources.length, "| video links", [IG, FB, TT].filter(Boolean).length)
  process.exit(0)
}
await sql`update blog_posts set content=${content}, content_es=${contentEs}, tags=${JSON.stringify(tags)}::jsonb, sources=${JSON.stringify(sources)}::jsonb,
  image_url=${imageUrl}, updated_at=now() where id=${existing.id} and slug=${SLUG}`
console.log("updated", existing.id, SLUG, "| status unchanged:", existing.status, "| cover", imageUrl)

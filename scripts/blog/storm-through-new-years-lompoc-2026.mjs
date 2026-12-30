// News: the New Year's storm in Lompoc (NWS forecast + alerts), the Vandenberg USSF-494 delay and three member picks
// (companion to the Dec 30 2026 "Storm through New Year's" video). Plan + caption: content/social/video/out/storm-nye-dec30/CAPTION.md.
// Graphics = frames of the video itself (satellite © Mapbox © Maxar; member photos + logos from each member's Lompoc Locals page).
// Forecast numbers = NWS as of Dec 30 11:42 AM PST (the video used the 7:52 AM PST run, a degree or two different; the figure says so).
// Check only (no uploads, no DB): DRY=1 node --env-file=.env.local scripts/blog/storm-through-new-years-lompoc-2026.mjs
// Publish: PUBLISH=1 node --env-file=.env.local scripts/blog/storm-through-new-years-lompoc-2026.mjs
import { readFileSync } from "node:fs"
import { put } from "@vercel/blob"
import { neon } from "@neondatabase/serverless"
const dry = process.env.DRY === "1"
const sql = dry ? null : neon(process.env.DATABASE_URL)
const SLUG = "storm-through-new-years-lompoc-2026"
const DIR = "content/social/video/out/storm-nye-dec30/web"
const COVER = "content/blog/covers/storm-through-new-years-lompoc-2026.jpg"
const publish = process.env.PUBLISH === "1"
const IG = "https://www.instagram.com/reel/DhlcHLMCYKi/"
const FB = "https://facebook.com/1898952607093480/videos/2158254678142047"
const TT = "https://www.tiktok.com/@lompoclocals/video/7725186237702638878"
const SRC = "?src=blog-storm-nye-dec30"
const [existing] = dry ? [] : await sql`select id, image_url, content from blog_posts where slug = ${SLUG}`
const want = ["board", "launch", "don", "eddie", "jsglass"]
const urls = {}
for (const k of want) {
  readFileSync(`${DIR}/${k}.jpg`)
  const m = existing?.content?.match(new RegExp(`https://[^"]+/blog/storm-nye-${k}-[^"]+\\.jpg`))
  urls[k] = dry ? `https://example.invalid/blog/storm-nye-${k}.jpg` : m ? m[0] : (await put(`blog/storm-nye-${k}.jpg`, readFileSync(`${DIR}/${k}.jpg`), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url
}
readFileSync(COVER)
const imageUrl = dry ? "https://example.invalid/cover.jpg" : existing?.image_url ?? (await put("blog/storm-through-new-years-lompoc-2026-cover.jpg", readFileSync(COVER), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url
const fig = (k, cap) => `<figure><img src="${urls[k]}" alt="${cap.replace(/"/g, "&quot;")}" loading="lazy"><figcaption>${cap}</figcaption></figure>`
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`
const faqHtml = (title, qa) => `<h2>${title}</h2>` + qa.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join("")
const faqLd = (qa) => ({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: qa.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a.replace(/<[^>]+>/g, "") } })) })

// NWS forecast for Lompoc, issued Dec 30 2026 11:42 AM PST.
const days = [
  ["Tonight (Wed)", "Light rain", "—", "51°", "98%", "SW 5–20 mph"],
  ["New Year's Eve (Thu)", "Light rain, rain at night", "61°", "46°", "94–99%", "SW, then SSE 10–25 mph at night"],
  ["New Year's Day (Fri)", "Rain and wind", "59°", "42°", "96%", "SSW 20–25 mph"],
  ["Saturday", "Light rain likely", "59°", "40°", "72%", "NW 15–20 mph"],
  ["Sunday", "Light rain", "60°", "45°", "84%", "S up to 10 mph"],
]
const daysEs = [
  ["Esta noche (mié)", "Lluvia ligera", "—", "51°", "98%", "SO 5–20 mph"],
  ["Víspera de Año Nuevo (jue)", "Lluvia ligera, lluvia de noche", "61°", "46°", "94–99%", "SO, luego SSE 10–25 mph de noche"],
  ["Año Nuevo (vie)", "Lluvia y viento", "59°", "42°", "96%", "SSO 20–25 mph"],
  ["Sábado", "Probable lluvia ligera", "59°", "40°", "72%", "NO 15–20 mph"],
  ["Domingo", "Lluvia ligera", "60°", "45°", "84%", "S hasta 10 mph"],
]
const table = (head, rows) => `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`

const qa = [
  ["How long is the Flood Watch for Lompoc?", "The National Weather Service Flood Watch runs from Wednesday morning, Dec 30, through late Friday night, until 4 AM Saturday, Jan 2."],
  ["How windy will it be on New Year's Day in Lompoc?", "A Wind Advisory runs from 9 PM Thursday to 3 AM Saturday, with gusts near 45 mph. New Year's Day itself calls for rain and SSW winds of 20 to 25 mph."],
  ["When will the last Vandenberg launch of 2026 fly?", "The storm halted the USSF-494 Falcon 9 countdown. SpaceX lists Sunday as the target, but the date can still shift with the weather."],
  ["Where do I report flooding in Lompoc?", "Call non-emergency dispatch at (805) 736-2341 or the Streets Department at (805) 875-8021. In an emergency, call 911."],
]
const qaEs = [
  ["¿Cuánto dura la Vigilancia de Inundación en Lompoc?", "La Vigilancia de Inundación del Servicio Meteorológico Nacional va desde la mañana del miércoles 30 de diciembre hasta la madrugada del sábado 2 de enero, a las 4 AM."],
  ["¿Qué tanto viento habrá en Año Nuevo en Lompoc?", "Hay un Aviso de Viento desde las 9 PM del jueves hasta las 3 AM del sábado, con ráfagas de cerca de 45 mph. Para el día de Año Nuevo se espera lluvia y viento del SSO de 20 a 25 mph."],
  ["¿Cuándo despegará el último lanzamiento de 2026 en Vandenberg?", "La tormenta detuvo la cuenta regresiva del Falcon 9 USSF-494. SpaceX apunta al domingo, pero la fecha todavía puede cambiar por el clima."],
  ["¿Dónde reporto una inundación en Lompoc?", "Llama a la línea de no emergencias al (805) 736-2341 o al Departamento de Calles al (805) 875-8021. En una emergencia, llama al 911."],
]

const content = `<p>A winter storm is settling over Lompoc through New Year's. The National Weather Service has a Flood Watch out until early Saturday, a Wind Advisory for New Year's Eve night into Saturday, and a High Surf Warning at the beaches. We covered it in a short video (<a href="${IG}" rel="nofollow">Instagram</a> · <a href="${FB}" rel="nofollow">Facebook</a> · <a href="${TT}" rel="nofollow">TikTok</a>); here is the full forecast, the alerts with their exact windows, and where to get help.</p>
${fig("board", "The five-day board from our video, built on the National Weather Service forecast of the morning of Dec 30. The updated numbers are in the table below.")}

<h2>The forecast, day by day</h2>
${table(["Day", "Sky", "High", "Low", "Rain chance", "Wind"], days)}
<p>Numbers from the National Weather Service forecast for Lompoc, issued Dec 30 at 11:42 AM. Forecasts change; check <a href="https://forecast.weather.gov/MapClick.php?lat=34.6391&lon=-120.4579" rel="nofollow">weather.gov</a> before you head out.</p>

<h2>The alerts and when they end</h2>
<ul>
<li><strong>Flood Watch:</strong> Wednesday morning through late Friday night, until 4 AM Saturday.</li>
<li><strong>Wind Advisory:</strong> until 9 PM tonight, then again from 9 PM Thursday (New Year's Eve) to 3 AM Saturday, with gusts near 45 mph.</li>
<li><strong>High Surf Warning:</strong> at the beaches, waves of 15 to 22 feet, until 2 PM Saturday. Stay off the rocks and jetties.</li>
<li><strong>Coastal Flood Advisory:</strong> until 9 AM Saturday.</li>
</ul>

<h2>Flooding: what the city is doing, and who to call</h2>
<p>City crews have been clearing storm drains of leaves and debris ahead of the rain, and H Street is one of the roads that tends to pool. If you see flooding or a blocked drain, call non-emergency dispatch at (805) 736-2341 or the Streets Department at (805) 875-8021. KSBY reports sandbags are available across from Fire Station 51; check <a href="https://cityoflompoc.com" rel="nofollow">cityoflompoc.com</a> for current details. More in our story <a href="/blog/lompoc-readies-drainage-systems-as-residents-brace-for-winter-rain">Lompoc readies drainage systems as residents brace for winter rain</a>.</p>

<h2>Vandenberg's last launch of 2026 is on hold</h2>
${fig("launch", "From our video: the USSF-494 launch from SLC-4E at Vandenberg, on hold for the storm. Satellite © Mapbox © Maxar.")}
<p>The storm stopped the countdown for SpaceX's USSF-494 Falcon 9, which was set to be the West Coast's last liftoff of the year. SpaceX lists Sunday as the new target, and the date can still shift. Full story: <a href="/blog/weather-delays-spacex-launch-at-vandenberg">Weather delays SpaceX launch at Vandenberg</a>.</p>

<h2>Staying in? Local picks from our members</h2>
${fig("don", "Panadería Don Tacho, 1133 N H St, Ste B")}
<p><a href="/biz/panader-a-don-tacho${SRC}"><strong>Panadería Don Tacho</strong></a> · Pan dulce for a rainy night, and right now your coffee is on the house with any bread.</p>
${fig("eddie", "Eddie's Grill, 1325 N H St")}
<p><a href="/biz/eddies-grill${SRC}"><strong>Eddie's Grill</strong></a> · Char-grilled burgers, pastrami and shakes for a burger night in.</p>
${fig("jsglass", "J's Glass Co, 1040 W Ocean Ave")}
<p><a href="/biz/js-glass-co${SRC}"><strong>J's Glass Co</strong></a> · Window repairs, installs and storefronts, if the wind cracks one.</p>

${faqHtml("Quick answers", qa)}${ld(faqLd(qa))}

<div class="not-prose my-8 rounded-2xl border border-primary/20 bg-accent p-6">
<p class="text-lg font-bold text-accent-foreground">Lompoc's news, every Monday</p>
<p class="mt-1 text-sm text-accent-foreground/85">One email a week with the news, the events and the new places in town. No spam, unsubscribe anytime.</p>
<p class="mt-3"><a href="/subscribe?src=blog-storm-nye-dec30" class="inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground no-underline">Get the Monday email →</a></p>
<p class="mt-3 text-sm text-accent-foreground/85">Own a business in Lompoc? <a href="/for-businesses?src=blog-storm-nye-dec30" class="font-semibold">List it on Lompoc Locals</a>.</p>
</div>
<div class="sources"><p>Sources: <a href="https://forecast.weather.gov/MapClick.php?lat=34.6391&lon=-120.4579" rel="nofollow">National Weather Service forecast and active alerts for Lompoc (Dec 30, 2026)</a> · <a href="https://www.noozhawk.com/weather-prompts-delay-of-spacex-rocket-launch-at-vandenberg/" rel="nofollow">Noozhawk, launch delay</a> · <a href="https://www.ksby.com/lompoc-valley/lompoc-crews-prepare-for-more-rain-as-residents-raise-flooding-concerns" rel="nofollow">KSBY, Lompoc drainage work</a>. Satellite imagery © Mapbox © Maxar. Member photos and logos from each member's Lompoc Locals page.</p></div>`

const contentEs = `<p>Una tormenta de invierno se instala sobre Lompoc hasta Año Nuevo. El Servicio Meteorológico Nacional tiene una Vigilancia de Inundación hasta la madrugada del sábado, un Aviso de Viento para la noche de la víspera de Año Nuevo hasta el sábado, y una Advertencia de Oleaje Alto en las playas. Lo contamos en un video corto (<a href="${IG}" rel="nofollow">Instagram</a> · <a href="${FB}" rel="nofollow">Facebook</a> · <a href="${TT}" rel="nofollow">TikTok</a>); aquí está el pronóstico completo, las alertas con sus horarios exactos y dónde pedir ayuda.</p>
${fig("board", "El tablero de cinco días de nuestro video, hecho con el pronóstico del Servicio Meteorológico Nacional de la mañana del 30 de diciembre. Los números actualizados están en la tabla de abajo.")}

<h2>El pronóstico, día por día</h2>
${table(["Día", "Cielo", "Máx.", "Mín.", "Prob. de lluvia", "Viento"], daysEs)}
<p>Números del pronóstico del Servicio Meteorológico Nacional para Lompoc, emitido el 30 de diciembre a las 11:42 AM. Los pronósticos cambian; revisa <a href="https://forecast.weather.gov/MapClick.php?lat=34.6391&lon=-120.4579" rel="nofollow">weather.gov</a> antes de salir.</p>

<h2>Las alertas y cuándo terminan</h2>
<ul>
<li><strong>Vigilancia de Inundación:</strong> desde el miércoles por la mañana hasta el viernes en la noche, hasta las 4 AM del sábado.</li>
<li><strong>Aviso de Viento:</strong> hasta las 9 PM de hoy, y otra vez desde las 9 PM del jueves (víspera de Año Nuevo) hasta las 3 AM del sábado, con ráfagas de cerca de 45 mph.</li>
<li><strong>Advertencia de Oleaje Alto:</strong> en las playas, olas de 15 a 22 pies, hasta las 2 PM del sábado. No te subas a las rocas ni a los rompeolas.</li>
<li><strong>Aviso de Inundación Costera:</strong> hasta las 9 AM del sábado.</li>
</ul>

<h2>Inundaciones: qué hace la ciudad y a quién llamar</h2>
<p>Los equipos de la ciudad han limpiado hojas y basura de los drenajes antes de la lluvia, y la calle H es una de las que suele encharcarse. Si ves una inundación o un drenaje tapado, llama a la línea de no emergencias al (805) 736-2341 o al Departamento de Calles al (805) 875-8021. KSBY informa que hay costales de arena frente a la Estación de Bomberos 51; revisa <a href="https://cityoflompoc.com" rel="nofollow">cityoflompoc.com</a> para los detalles actuales. Más en nuestra nota <a href="/es/blog/lompoc-readies-drainage-systems-as-residents-brace-for-winter-rain">Lompoc prepara sus drenajes para la lluvia de invierno</a>.</p>

<h2>El último lanzamiento de 2026 en Vandenberg, en pausa</h2>
${fig("launch", "De nuestro video: el lanzamiento USSF-494 desde SLC-4E en Vandenberg, en pausa por la tormenta. Satélite © Mapbox © Maxar.")}
<p>La tormenta detuvo la cuenta regresiva del Falcon 9 USSF-494 de SpaceX, que iba a ser el último despegue del año en la Costa Oeste. SpaceX apunta al domingo, y la fecha todavía puede cambiar. Nota completa: <a href="/es/blog/weather-delays-spacex-launch-at-vandenberg">El clima retrasa el lanzamiento de SpaceX en Vandenberg</a>.</p>

<h2>¿Te quedas en casa? Recomendaciones de nuestros miembros</h2>
${fig("don", "Panadería Don Tacho, 1133 N H St, Ste B")}
<p><a href="/es/biz/panader-a-don-tacho${SRC}"><strong>Panadería Don Tacho</strong></a> · Pan dulce para una noche de lluvia, y ahora el café va por la casa con cualquier pan.</p>
${fig("eddie", "Eddie's Grill, 1325 N H St")}
<p><a href="/es/biz/eddies-grill${SRC}"><strong>Eddie's Grill</strong></a> · Hamburguesas a la parrilla, pastrami y malteadas para una noche de hamburguesas en casa.</p>
${fig("jsglass", "J's Glass Co, 1040 W Ocean Ave")}
<p><a href="/es/biz/js-glass-co${SRC}"><strong>J's Glass Co</strong></a> · Reparación e instalación de ventanas y fachadas, si el viento rompe una.</p>

${faqHtml("Respuestas rápidas", qaEs)}${ld(faqLd(qaEs))}

<div class="not-prose my-8 rounded-2xl border border-primary/20 bg-accent p-6">
<p class="text-lg font-bold text-accent-foreground">Las noticias de Lompoc, cada lunes</p>
<p class="mt-1 text-sm text-accent-foreground/85">Un correo por semana con las noticias, los eventos y los lugares nuevos del pueblo. Sin spam, cancela cuando quieras.</p>
<p class="mt-3"><a href="/es/subscribe?src=blog-storm-nye-dec30" class="inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground no-underline">Quiero el correo del lunes →</a></p>
<p class="mt-3 text-sm text-accent-foreground/85">¿Tienes un negocio en Lompoc? <a href="/es/for-businesses?src=blog-storm-nye-dec30" class="font-semibold">Ponlo en Lompoc Locals</a>.</p>
</div>
<div class="sources"><p>Fuentes: <a href="https://forecast.weather.gov/MapClick.php?lat=34.6391&lon=-120.4579" rel="nofollow">Servicio Meteorológico Nacional, pronóstico y alertas activas para Lompoc (30 de diciembre de 2026)</a> · <a href="https://www.noozhawk.com/weather-prompts-delay-of-spacex-rocket-launch-at-vandenberg/" rel="nofollow">Noozhawk, retraso del lanzamiento</a> · <a href="https://www.ksby.com/lompoc-valley/lompoc-crews-prepare-for-more-rain-as-residents-raise-flooding-concerns" rel="nofollow">KSBY, trabajos de drenaje en Lompoc</a>. Imágenes satelitales © Mapbox © Maxar. Fotos y logos de cada miembro, de su página en Lompoc Locals.</p></div>`

const row = {
  title: "Storm Through New Year's: Lompoc's Forecast, Alerts and the Vandenberg Delay",
  excerpt: "Rain through New Year's, a Flood Watch until early Saturday, gusts near 45 mph New Year's Eve night, a High Surf Warning at the beaches, and the year's last Vandenberg launch on hold. The full NWS forecast, alert windows and who to call.",
  titleEs: "Tormenta hasta Año Nuevo: pronóstico, alertas y el retraso en Vandenberg",
  excerptEs: "Lluvia hasta Año Nuevo, Vigilancia de Inundación hasta el sábado temprano, ráfagas de cerca de 45 mph la noche de la víspera, oleaje alto en las playas y el último lanzamiento del año en Vandenberg en pausa. Pronóstico, alertas y a quién llamar.",
  meta: "Lompoc New Year's storm: NWS forecast day by day, Flood Watch until 4 AM Sat, Wind Advisory Thu 9 PM–Sat 3 AM (gusts 45 mph), High Surf Warning, Vandenberg launch delay.",
  metaEs: "Tormenta de Año Nuevo en Lompoc: pronóstico del NWS día por día, Vigilancia de Inundación hasta las 4 AM del sábado, Aviso de Viento con ráfagas de 45 mph y el retraso en Vandenberg.",
}
const tags = ["weather", "storm", "new year's eve", "flood watch", "vandenberg", "video", "topic:weather"]
const sources = [
  { name: "National Weather Service: forecast and active alerts for Lompoc (Dec 30, 2026)", url: "https://forecast.weather.gov/MapClick.php?lat=34.6391&lon=-120.4579", kind: "primary" },
  { name: "Noozhawk: Weather prompts delay of SpaceX rocket launch at Vandenberg", url: "https://www.noozhawk.com/weather-prompts-delay-of-spacex-rocket-launch-at-vandenberg/", kind: "outlet" },
  { name: "KSBY: Lompoc crews prepare for more rain", url: "https://www.ksby.com/lompoc-valley/lompoc-crews-prepare-for-more-rain-as-residents-raise-flooding-concerns", kind: "outlet" },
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
    values (${SLUG}, ${row.title}, ${row.excerpt}, ${content}, ${imageUrl}, 'local-news', ${JSON.stringify(tags)}::jsonb, ${JSON.stringify(sources)}::jsonb, ${publish ? "published" : "draft"},
      ${publish ? new Date() : null}, 'Lompoc Locals Team', ${row.meta}, ${row.titleEs}, ${row.excerptEs}, ${contentEs}, ${row.metaEs}) returning id`
  console.log("inserted", r.id, publish ? "PUBLISHED" : "draft", imageUrl)
}

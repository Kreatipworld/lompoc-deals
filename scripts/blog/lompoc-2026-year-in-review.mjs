// Story: "Lompoc's 2026 in 30 seconds" (blog twin of the New Year's year-in-review reel, built Dec 26 2026).
// Six sourced beats + the 22 paying members as the payoff. Beats, sources and checks:
//   content/social/video/out/year-2026-dec26/{STORIES.md,notes.txt,members.json}. Graphics = the video's own frames (web/).
// Dry run (no writes, prints the post):  DRY=1 node --env-file=.env.local scripts/blog/lompoc-2026-year-in-review.mjs
// Draft:   node --env-file=.env.local scripts/blog/lompoc-2026-year-in-review.mjs
// Publish (only after Andres approves and the video is posted): REEL=<instagram reel url> PUBLISH=1 node --env-file=.env.local scripts/blog/lompoc-2026-year-in-review.mjs
import { readFileSync } from "node:fs"
import { put } from "@vercel/blob"
import { neon } from "@neondatabase/serverless"
const sql = neon(process.env.DATABASE_URL)
const SLUG = "lompoc-2026-year-in-review"
const SRC = "story-year-2026"
const DIR = "content/social/video/out/year-2026-dec26/web"
const COVER = "content/blog/covers/lompoc-2026-year-in-review.jpg"
const REEL = process.env.REEL || "https://www.instagram.com/lompoclocals_/"
const publish = process.env.PUBLISH === "1"
const dry = process.env.DRY === "1"
if (publish && !process.env.REEL) throw new Error("set REEL to the posted reel url before publishing")
const [existing] = await sql`select id, image_url, content from blog_posts where slug = ${SLUG}`
const want = ["flower", "spencers", "braves", "launch", "landoffice", "trails", "members", "end"]
const urls = {}
for (const k of want) {
  const m = existing?.content?.match(new RegExp(`https://[^"]+/blog/year-2026-${k}-[^"]+\\.jpg`))
  urls[k] = m ? m[0] : dry ? `file://${DIR}/${k}.jpg` : (await put(`blog/year-2026-${k}.jpg`, readFileSync(`${DIR}/${k}.jpg`), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url
}
const imageUrl = existing?.image_url ?? (dry ? `file://${COVER}` : (await put("blog/lompoc-2026-year-in-review-cover.jpg", readFileSync(COVER), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url)
const fig = (k, cap) => `<figure><img src="${urls[k]}" alt="${cap.replace(/<[^>]+>/g, "").replace(/"/g, "&quot;")}" loading="lazy"><figcaption>${cap}</figcaption></figure>`
const SAT = "Frame from our video. Terrain and imagery © Mapbox © Maxar"
const SAT_ES = "Cuadro de nuestro video. Terreno e imágenes © Mapbox © Maxar"

// The 22 paying members on the video's logo wall, same alphabetical order (equal tiles, equal time).
// Santa Robin has no logo yet, so it is not on the wall and not named here (same rule as the Christmas card).
const M = [
  ["arthur-a-wise-inc", "Arthur A. Wise, Inc."], ["benchmark-flooring-tile", "Benchmark Flooring &amp; Tile"], ["clark-builders-inc", "Clark Builders, Inc."],
  ["eddies-grill", "Eddie's Grill"], ["empire-real-estate-group-maressa-the-realtor", "Maressa the Realtor (Empire Real Estate Group)"],
  ["hangar-7-social-house", "Hangar 7 Social House"], ["in-out-tires-lpc", "In&amp;Out Tires"], ["js-glass-co", "J's Glass Co"],
  ["live-love-dance-productions", "Live &amp; Love Dance Productions"], ["lompoc-valley-florist", "Lompoc Valley Florist"],
  ["paisano-s-family-barbershop", "Paisano’s Family Barbershop"], ["panader-a-don-tacho", "Panadería Don Tacho"],
  ["primeshield-pest-solutions", "PrimeShield Pest Solutions"], ["sweet-baking-co", "Sweet Baking Co."], ["taqueria-don-tacho", "Taqueria Don Tacho"],
  ["the-garden-shoppe", "The Garden Shoppe"], ["the-morning-stop", "The Morning Stop"], ["the-waxed-honey", "The Waxed Honey"], ["toro-loco", "Toro Loco"],
  ["vargas-jewelers-trophies-awards", "Vargas Jewelers Trophies &amp; Awards"], ["west-coast-industries", "West Coast Industries"], ["wm-rieck-plumbing-co", "Wm Rieck Plumbing Co"],
]
const list = (pre) => `<ul>${M.map(([s, n]) => `<li><a href="${pre}/biz/${s}">${n}</a></li>`).join("")}</ul>`

const S = {
  ksbyFlower: "https://ksby.com/lompoc-valley/lompoc-valley-flower-festival-marks-73rd-year-with-america-in-bloom-250-years-celebration",
  nbcFlower: "https://www.nbclosangeles.com/worth-the-trip/lompocs-big-blossom-y-bash-honors-famous-flower-fields/3904396/",
  indyFlower: "https://www.independent.com/2026/06/15/73d-annual-lompoc-valley-flower-festival-set-for-june-25-28-2026/",
  ksbySpencers: "https://www.ksby.com/lompoc-valley/opening-date-set-for-new-lompoc-grocery-store",
  edhatSpencers: "https://www.edhat.com/news/spencers-fresh-markets-lompoc-opens/",
  maxpreps: "https://www.maxpreps.com/ca/lompoc/lompoc-braves/football/schedule/",
  ksbyLaunch: "https://www.ksby.com/news/launch-tracker/vandenberg-space-force-base-preparing-for-81st-launch-of-2026",
  aolRecord: "https://www.aol.com/articles/vandenberg-space-force-breaks-annual-165639761.html",
  vsfb: "https://www.vandenberg.spaceforce.mil/News/",
  noozLand: "https://www.noozhawk.com/lompoc-theatre-project-moves-historic-land-office-to-original-location/",
  recordTheatre: "https://lompocrecord.com/news/local/lompoc-theatre-finishes-roof-project-starts-seismic-upgrades-as-phase-ii-nears-end/article_715b384e-0f9d-5a0a-b902-a7bd75a7c02e.html",
  ltp: "https://lompoctheatre.org/",
  noozTrails: "https://www.noozhawk.com/expanded-bodger-trail-network-gets-its-day-in-the-sun-with-grand-opening-dec-19/",
  ksbyTrails: "https://www.ksby.com/lompoc-valley/six-years-of-community-effort-brings-new-four-mile-trail-to-lompoc",
}
const a = (k, t) => `<a href="${S[k]}" rel="nofollow">${t}</a>`
const box = (es) => `<div class="not-prose my-8 rounded-2xl border border-primary/20 bg-accent p-6">
<p class="text-lg font-bold text-accent-foreground">${es ? "Las historias de Lompoc en tu correo" : "Lompoc's stories in your inbox"}</p>
<p class="mt-1 text-sm text-accent-foreground/85">${es ? "Un correo por semana con los eventos, los lugares nuevos e historias como esta. Gratis, sin spam, cancela cuando quieras." : "One email a week with the events, the new places and stories like this one. Free, no spam, unsubscribe anytime."}</p>
<p class="mt-3"><a href="${es ? "/es" : ""}/subscribe?src=${SRC}" class="inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground no-underline">${es ? "Quiero el correo →" : "Get the email →"}</a></p>
</div>`

const content = `<p>Twelve months, six stories, one valley. Here is Lompoc's 2026 the way our <a href="${REEL}" rel="nofollow">30-second year-in-review video</a> tells it, month by month, with every number and every source.</p>

<h2>June: the Flower Festival bloomed for the 73rd time</h2>
${fig("flower", "Ryon Memorial Park, home of the Flower Festival. " + SAT)}
<p>The 73rd Lompoc Valley Flower Festival filled Ryon Memorial Park from June 25 to 28, under the theme "America in Bloom: 250 Years", a nod to the valley's flower-growing past and to the country's 250th birthday. The festival grew out of a 1922 women's club flower show and has been an annual event since 1952. Read <a href="/blog/lompoc-flower-fields-seed-capital">how the valley became the Seed Capital of the World</a>.</p>

<h2>August: Spencer's Fresh Market opened on North H Street</h2>
${fig("spencers", "1009 North H Street, the former Big Lots center. " + SAT)}
<p>On August 19, Spencer's Fresh Market opened at 1009 North H Street, in the former Big Lots building. It is the family-run Central Coast grocer's third store, after Santa Maria and Morro Bay, and it gave the north side of town a full grocery run close to home. Our <a href="/blog/spencers-fresh-market-now-open-lompoc">opening-day story</a> has the details; the store is on our <a href="/biz/spencers-fresh-market-lompoc">directory</a> too.</p>

<h2>Fall: the Braves won their first six games</h2>
${fig("braves", "Huyck Stadium, home of the Lompoc Braves. " + SAT)}
<p>Lompoc High opened the season 6-0, beating Santa Ynez 42-0, Cabrillo 38-2, Pioneer Valley 48-6, Dublin 41-7, Morro Bay 47-0 and Paso Robles 44-14, and finished 8-4. Every score of the year lives on our <a href="/football">Lompoc football page</a>.</p>

<h2>October: Vandenberg broke its launch record</h2>
${fig("launch", "Space Launch Complex 4 at Vandenberg Space Force Base. " + SAT)}
<p>Vandenberg Space Force Base passed its yearly launch total in late October, with the 72nd launch of 2026, and kept going: the NROL-132 mission on December 5 was the base's 81st launch of the year. That is why the video says "more than eighty": the final 2026 count will come from the base after the last launches of December. Outlets count a little differently (launches the base supports versus range launches), so we round down, not up.</p>

<h2>November: the old Land Office rolled home to H Street</h2>
${fig("landoffice", "112 North H Street, the Lompoc Theatre lot. " + SAT)}
<p>On November 18, the Lompoc Theatre Project rolled the Land Office, the town's oldest wooden commercial building, from the back of the theatre lot to a new foundation on H Street, within about 15 feet of where it stood in the 1800s. The theatre's new roof is done too, and its full reopening is planned for 2028. Read our <a href="/blog/lompoc-theatre-update-roof-done-land-office-back-on-h-street">theatre update</a> or visit the <a href="/biz/lompoc-theatre">Lompoc Theatre Project page</a>.</p>

<h2>December: four new miles of trails opened above town</h2>
${fig("trails", "The Lompoc Trails trailhead at the top of South Z Street. " + SAT)}
<p>On December 19, the expanded Bodger trail network opened with a ribbon-cutting at the top of South Z Street: more than four miles of new hiking and biking trails, built by volunteers with the Lompoc Valley Parks, Recreation and Pool Foundation and Santa Barbara County Parks. Read our <a href="/blog/lompoc-trails-grand-opening-bodger-trail-2026">trail guide</a>.</p>

<h2>Brought to you by our members</h2>
${fig("members", "The members wall from our video, in alphabetical order. Logos courtesy of our members")}
<p>Every story we told this year was brought to you by the local businesses that back Lompoc Locals. Thank you:</p>
${list("")}
${fig("end", "Here's to 2027, Lompoc")}
<p>What was your Lompoc moment of 2026? Tell us in the comments on the <a href="${REEL}" rel="nofollow">video</a>.</p>
${box(false)}
<p>Own a business in Lompoc? <a href="/for-businesses?src=${SRC}">List it on Lompoc Locals</a>.</p>
<div class="sources"><p>Sources: Flower Festival: ${a("ksbyFlower", "KSBY")}, ${a("nbcFlower", "NBC Los Angeles")}, ${a("indyFlower", "Santa Barbara Independent")}. Spencer's: ${a("ksbySpencers", "KSBY")}, ${a("edhatSpencers", "Edhat")}. Braves: ${a("maxpreps", "MaxPreps")}. Launches: ${a("ksbyLaunch", "KSBY")}, ${a("aolRecord", "USA TODAY Network")}, ${a("vsfb", "Vandenberg Space Force Base")}. Land Office: ${a("noozLand", "Noozhawk")}, ${a("recordTheatre", "Lompoc Record")}, ${a("ltp", "Lompoc Theatre Project")}. Trails: ${a("noozTrails", "Noozhawk")}, ${a("ksbyTrails", "KSBY")}. Terrain and imagery © <a href="https://www.mapbox.com/about/maps/" rel="nofollow">Mapbox</a> © Maxar. Logos courtesy of our members.</p></div>`

const contentEs = `<p>Doce meses, seis historias, un valle. Así fue el 2026 de Lompoc, como lo cuenta nuestro <a href="${REEL}" rel="nofollow">video de 30 segundos</a>, mes por mes, con cada número y cada fuente.</p>

<h2>Junio: el Festival de las Flores floreció por 73.ª vez</h2>
${fig("flower", "Ryon Memorial Park, sede del Festival de las Flores. " + SAT_ES)}
<p>El 73.º Lompoc Valley Flower Festival llenó Ryon Memorial Park del 25 al 28 de junio, con el tema "America in Bloom: 250 Years", un guiño al pasado floral del valle y a los 250 años del país. El festival nació de una exhibición de flores de un club de mujeres en 1922 y es anual desde 1952. Lee <a href="/es/blog/lompoc-flower-fields-seed-capital">cómo el valle se volvió la Capital Mundial de la Semilla</a>.</p>

<h2>Agosto: Spencer's Fresh Market abrió en North H Street</h2>
${fig("spencers", "1009 North H Street, el antiguo centro de Big Lots. " + SAT_ES)}
<p>El 19 de agosto abrió Spencer's Fresh Market en 1009 North H Street, en el antiguo edificio de Big Lots. Es la tercera tienda de esta cadena familiar de la Costa Central, después de Santa Maria y Morro Bay, y le dio al norte del pueblo un supermercado completo cerca de casa. Nuestra <a href="/es/blog/spencers-fresh-market-now-open-lompoc">nota del día de apertura</a> tiene los detalles; la tienda también está en nuestro <a href="/es/biz/spencers-fresh-market-lompoc">directorio</a>.</p>

<h2>Otoño: los Braves ganaron sus primeros seis partidos</h2>
${fig("braves", "Huyck Stadium, casa de los Lompoc Braves. " + SAT_ES)}
<p>Lompoc High empezó la temporada 6-0, con victorias sobre Santa Ynez 42-0, Cabrillo 38-2, Pioneer Valley 48-6, Dublin 41-7, Morro Bay 47-0 y Paso Robles 44-14, y terminó 8-4. Todos los marcadores del año están en nuestra <a href="/es/football">página de fútbol americano de Lompoc</a>.</p>

<h2>Octubre: Vandenberg rompió su récord de lanzamientos</h2>
${fig("launch", "Space Launch Complex 4 en la Base de la Fuerza Espacial Vandenberg. " + SAT_ES)}
<p>La Base de la Fuerza Espacial Vandenberg superó su total anual de lanzamientos a finales de octubre, con el lanzamiento número 72 de 2026, y siguió: la misión NROL-132 del 5 de diciembre fue el lanzamiento 81 del año. Por eso el video dice "más de ochenta": la cifra final de 2026 la dará la base después de los últimos lanzamientos de diciembre. Los medios cuentan de forma un poco distinta, así que redondeamos hacia abajo, no hacia arriba.</p>

<h2>Noviembre: la vieja Land Office volvió a H Street</h2>
${fig("landoffice", "112 North H Street, el terreno del Lompoc Theatre. " + SAT_ES)}
<p>El 18 de noviembre, el Lompoc Theatre Project movió la Land Office, el edificio comercial de madera más antiguo del pueblo, desde el fondo del terreno del teatro hasta una nueva base sobre H Street, a unos 15 pies de donde estuvo en el siglo XIX. El techo nuevo del teatro ya está terminado y su reapertura completa está planeada para 2028. Lee nuestra <a href="/es/blog/lompoc-theatre-update-roof-done-land-office-back-on-h-street">actualización del teatro</a> o visita la <a href="/es/biz/lompoc-theatre">página del Lompoc Theatre Project</a>.</p>

<h2>Diciembre: cuatro millas nuevas de senderos sobre el pueblo</h2>
${fig("trails", "La entrada de Lompoc Trails, al final de South Z Street. " + SAT_ES)}
<p>El 19 de diciembre se inauguró la red ampliada de senderos Bodger, con un corte de listón al final de South Z Street: más de cuatro millas nuevas para caminar y andar en bicicleta, construidas por voluntarios con la Lompoc Valley Parks, Recreation and Pool Foundation y los parques del condado de Santa Barbara. Lee nuestra <a href="/es/blog/lompoc-trails-grand-opening-bodger-trail-2026">guía de senderos</a>.</p>

<h2>Gracias a nuestros miembros</h2>
${fig("members", "El muro de miembros de nuestro video, en orden alfabético. Logotipos cortesía de nuestros miembros")}
<p>Cada historia que contamos este año fue posible gracias a los negocios locales que apoyan a Lompoc Locals. Gracias:</p>
${list("/es")}
${fig("end", "Por un gran 2027, Lompoc")}
<p>¿Cuál fue tu momento de Lompoc en 2026? Cuéntanos en los comentarios del <a href="${REEL}" rel="nofollow">video</a>.</p>
${box(true)}
<p>¿Tienes un negocio en Lompoc? <a href="/es/for-businesses?src=${SRC}">Ponlo en Lompoc Locals</a>.</p>
<div class="sources"><p>Fuentes: Festival de las Flores: ${a("ksbyFlower", "KSBY")}, ${a("nbcFlower", "NBC Los Angeles")}, ${a("indyFlower", "Santa Barbara Independent")}. Spencer's: ${a("ksbySpencers", "KSBY")}, ${a("edhatSpencers", "Edhat")}. Braves: ${a("maxpreps", "MaxPreps")}. Lanzamientos: ${a("ksbyLaunch", "KSBY")}, ${a("aolRecord", "USA TODAY Network")}, ${a("vsfb", "Base de la Fuerza Espacial Vandenberg")}. Land Office: ${a("noozLand", "Noozhawk")}, ${a("recordTheatre", "Lompoc Record")}, ${a("ltp", "Lompoc Theatre Project")}. Senderos: ${a("noozTrails", "Noozhawk")}, ${a("ksbyTrails", "KSBY")}. Terreno e imágenes © <a href="https://www.mapbox.com/about/maps/" rel="nofollow">Mapbox</a> © Maxar. Logotipos cortesía de nuestros miembros.</p></div>`

const row = {
  title: "Lompoc's 2026 in 30 Seconds: The Year in Review",
  excerpt: "Six stories, one valley: the 73rd Flower Festival, Spencer's on North H Street, the Braves' 6-0 start, Vandenberg's launch record, the Land Office's return to H Street and four new miles of trails.",
  titleEs: "El 2026 de Lompoc en 30 segundos: el año en resumen",
  excerptEs: "Seis historias, un valle: el 73.º Festival de las Flores, Spencer's en North H Street, el arranque 6-0 de los Braves, el récord de lanzamientos de Vandenberg, el regreso de la Land Office a H Street y cuatro millas nuevas de senderos.",
  meta: "Lompoc's 2026 year in review, month by month: the 73rd Flower Festival, Spencer's Fresh Market, Braves football, Vandenberg's launch record, the Land Office and the new Bodger trails, with sources.",
  metaEs: "El 2026 de Lompoc mes por mes: el 73.º Festival de las Flores, Spencer's Fresh Market, los Braves, el récord de lanzamientos de Vandenberg, la Land Office y los nuevos senderos Bodger, con fuentes.",
}
const tags = ["year in review", "2026", "new year", "members", "video", "topic:community"]
const sources = [
  { name: "KSBY: Flower Festival marks 73rd year", url: S.ksbyFlower, kind: "outlet" },
  { name: "NBC Los Angeles: Lompoc's flower festival", url: S.nbcFlower, kind: "outlet" },
  { name: "Santa Barbara Independent: 73rd Flower Festival June 25-28", url: S.indyFlower, kind: "outlet" },
  { name: "KSBY: opening date set for new Lompoc grocery store", url: S.ksbySpencers, kind: "outlet" },
  { name: "Edhat: Spencer's Fresh Markets Lompoc opens", url: S.edhatSpencers, kind: "outlet" },
  { name: "MaxPreps: Lompoc Braves football schedule", url: S.maxpreps, kind: "primary" },
  { name: "KSBY: Vandenberg's 81st launch of 2026", url: S.ksbyLaunch, kind: "outlet" },
  { name: "USA TODAY Network: Vandenberg breaks annual launch record", url: S.aolRecord, kind: "outlet" },
  { name: "Vandenberg Space Force Base news", url: S.vsfb, kind: "primary" },
  { name: "Noozhawk: Land Office moved to original location", url: S.noozLand, kind: "outlet" },
  { name: "Lompoc Record: theatre roof finished", url: S.recordTheatre, kind: "outlet" },
  { name: "Lompoc Theatre Project", url: S.ltp, kind: "primary" },
  { name: "Noozhawk: expanded Bodger trail network grand opening", url: S.noozTrails, kind: "outlet" },
  { name: "KSBY: new four-mile trail in Lompoc", url: S.ksbyTrails, kind: "outlet" },
]
if (dry) {
  console.log("DRY RUN (no writes):", existing ? `would update ${existing.id}` : "would insert", SLUG)
  console.log(row.title, "|", row.titleEs); console.log("images:", Object.values(urls).concat(imageUrl).join("\n  "))
  console.log("EN chars", content.length, "ES chars", contentEs.length, "members", M.length, "sources", sources.length)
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

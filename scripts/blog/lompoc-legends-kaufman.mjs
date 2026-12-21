// Story: Lompoc legends: Napoleon Kaufman and the 1990 Braves, the school's first CIF title one year after the 1989 heartbreak
// (companion to the Dec 21 2026 Learning from Lompoc video). Facts + sources = content/social/video/out/kaufman-dec21/notes.txt.
// Graphics = the video's own frames (illustrations by Lompoc Locals, not photographs; our own scoreboard graphics).
// Dry run (no uploads, no database writes; prints the post): DRY=1 node --env-file=.env.local scripts/blog/lompoc-legends-kaufman.mjs
// Draft:   node --env-file=.env.local scripts/blog/lompoc-legends-kaufman.mjs
// Publish (after the video is posted): REEL=<instagram reel url> PUBLISH=1 node --env-file=.env.local scripts/blog/lompoc-legends-kaufman.mjs
import { readFileSync, existsSync } from "node:fs"
import { put } from "@vercel/blob"
import { neon } from "@neondatabase/serverless"
const sql = neon(process.env.DATABASE_URL)
const SLUG = "lompoc-legends-napoleon-kaufman-1990-braves"
const DIR = "content/social/video/out/kaufman-dec21/web"
const COVER = "content/blog/covers/lompoc-legends-kaufman.jpg"
const REEL = process.env.REEL || "https://www.instagram.com/lompoclocals_/"
const dry = process.env.DRY === "1"
const publish = process.env.PUBLISH === "1" && !dry
if (publish && !process.env.REEL) throw new Error("set REEL to the posted reel url before publishing")
const want = ["heartbreak", "kaufman", "title", "honors", "today"]
for (const k of [...want.map((k) => `${DIR}/${k}.jpg`), COVER]) if (!existsSync(k)) throw new Error("missing " + k)
const [existing] = await sql`select id, image_url, content from blog_posts where slug = ${SLUG}`
const urls = {}
for (const k of want) {
  const m = existing?.content?.match(new RegExp(`https://[^"]+/blog/kaufman-${k}-[^"]+\\.jpg`))
  urls[k] = m ? m[0] : dry ? `${DIR}/${k}.jpg` : (await put(`blog/kaufman-${k}.jpg`, readFileSync(`${DIR}/${k}.jpg`), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url
}
const imageUrl = existing?.image_url ?? (dry ? COVER : (await put("blog/lompoc-legends-kaufman-cover.jpg", readFileSync(COVER), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url)
const fig = (k, cap) => `<figure><img src="${urls[k]}" alt="${cap.replace(/"/g, "&quot;")}" loading="lazy"><figcaption>${cap}</figcaption></figure>`
const ILL = "Frame from our video (illustration by Lompoc Locals, not a photograph)"
const ILL_ES = "Cuadro de nuestro video (ilustración de Lompoc Locals, no es una fotografía)"
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`
const faqHtml = (title, qa) => `<h2>${title}</h2>` + qa.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join("")
const faqLd = (qa) => ({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: qa.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a.replace(/<[^>]+>/g, "") } })) })

const qa = [
  ["When did Lompoc High win its first CIF football title?", "In 1990. Coach Dick Barrett's Braves finished 13-1 and won the CIF Southern Section Division VII final 12-7, the school's first CIF title."],
  ["What happened in the 1989 final?", "Lompoc and Serra of Gardena met in the 1989 CIF Southern Section Division VII final at El Camino College. Cal-Hi Sports says it was the first game in California history between two 13-0 teams. Serra won 34-31."],
  ["Who is Napoleon Kaufman?", "Lompoc High's most famous football player. The running back was the Cal-Hi Sports state player of the year in 1990, starred at the University of Washington, and was taken 18th overall in the first round of the 1995 NFL draft by the Oakland Raiders, where he played six seasons."],
  ["How many CIF titles has Lompoc High football won?", "Five CIF Southern Section titles, the first in 1990, with 13 appearances in title games."],
  ["Where do the Lompoc Braves play?", "Home games are at Huyck Stadium, 515 W College Ave, which Lompoc High shares with Cabrillo High. Scores, the schedule and game-day alerts are on <a href=\"/football\">lompoclocals.com/football</a>."],
]
const qaEs = [
  ["¿Cuándo ganó Lompoc High su primer título CIF de fútbol americano?", "En 1990. Los Braves del entrenador Dick Barrett terminaron 13-1 y ganaron la final de la División VII de la Sección Sur del CIF 12-7, el primer título CIF de la escuela."],
  ["¿Qué pasó en la final de 1989?", "Lompoc y Serra de Gardena jugaron la final de la División VII de la Sección Sur del CIF de 1989 en El Camino College. Según Cal-Hi Sports, fue el primer partido en la historia de California entre dos equipos 13-0. Serra ganó 34-31."],
  ["¿Quién es Napoleon Kaufman?", "El jugador de fútbol americano más famoso de Lompoc High. El corredor fue el jugador del año del estado de Cal-Hi Sports en 1990, brilló en la Universidad de Washington y los Oakland Raiders lo eligieron en el lugar 18 de la primera ronda del draft de la NFL de 1995; jugó seis temporadas con ellos."],
  ["¿Cuántos títulos CIF tiene el fútbol americano de Lompoc High?", "Cinco títulos de la Sección Sur del CIF, el primero en 1990, y 13 finales jugadas."],
  ["¿Dónde juegan los Lompoc Braves?", "Los partidos en casa son en el Huyck Stadium, 515 W College Ave, que Lompoc High comparte con Cabrillo High. Marcadores, calendario y alertas de partido en <a href=\"/es/football\">lompoclocals.com/football</a>."],
]

const content = `<p>Lompoc High's first reported football game was in 1921. The school's first CIF title took until 1990, and in 1989 the Braves came within three points of it. A year later, a running back named Napoleon Kaufman brought them back, and Lompoc finally won one. We told it in a <a href="${REEL}" rel="nofollow">short video</a> this week; this is the longer version, with the scores and the sources.</p>
${fig("heartbreak", "1989: the first title game in state history between two 13-0 teams. " + ILL)}

<h2>1989 · Thirteen and oh, twice</h2>
<p>The 1989 Braves went into the CIF Southern Section Division VII final unbeaten, and so did their opponent, Serra of Gardena. Cal-Hi Sports, which covered the game at El Camino College, calls it the first matchup in California history between two 13-0 teams. Kaufman was a junior. Serra won 34-31.</p>

<h2>1990 · Kaufman brings them back</h2>
${fig("kaufman", "Napoleon Kaufman, running back, Lompoc High. " + ILL)}
<p>In Kaufman's senior season, in the CIF Southern Section Division VII final, coach Dick Barrett's team won 12-7 and finished 13-1: the first CIF title in school history. (Cal-Hi Sports lists the 1990 opponent as Arroyo of El Monte; a reader corrected it to Arroyo Grande, so we leave the opponent's name out and keep the score.)</p>
${fig("title", "12-7: Lompoc's first CIF title. " + ILL)}

<h2>State player of the year, then the NFL</h2>
${fig("honors", "1990 state player of the year; 1995, first round. Our graphic over an illustration.")}
<p>After the 1990 season Kaufman was named the Cal-Hi Sports California High School Football Player of the Year. He went on to star at the University of Washington, and the Oakland Raiders took him with the 18th pick of the first round of the 1995 NFL draft. He played six seasons, all with the Raiders, and later became a minister and a high school football coach in the Bay Area.</p>

<h2>Today · Five titles</h2>
${fig("today", "Five CIF titles; home games at Huyck Stadium. " + ILL)}
<p>That 1990 team started a run. Lompoc High football has now won five CIF Southern Section titles, including back-to-back titles in 2002 and 2003 and the 2011 team that went 14-0, the best record in school history. The Braves have played in 13 title games. Home games are at <a href="/football">Huyck Stadium</a>, and our football page has the schedule, the scores and game-day alerts.</p>

<h2>Brought to you by Lompoc Locals members</h2>
<p>The video ended with two Lompoc businesses that belong on any game day: <a href="/biz/paisano-s-family-barbershop">Paisano's Family Barbershop</a> on V Street, and <a href="/biz/vargas-jewelers-trophies-awards">Vargas Jewelers Trophies &amp; Awards</a> on North H Street, who make the trophies and engrave the plaques.</p>

${faqHtml("Quick answers", qa)}${ld(faqLd(qa))}

<div class="not-prose my-8 rounded-2xl border border-primary/20 bg-accent p-6">
<p class="text-lg font-bold text-accent-foreground">More Lompoc, every Monday</p>
<p class="mt-1 text-sm text-accent-foreground/85">One email a week with the events, the scores, the new places and the stories like this one. Free, no spam, unsubscribe anytime.</p>
<p class="mt-3"><a href="/subscribe?src=story-kaufman" class="inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground no-underline">Get the Monday email →</a></p>
</div>
<div class="sources"><p>Sources: <a href="https://www.calhisports.com/2015/07/30/lompoc-fb-history-highlights/" rel="nofollow">Cal-Hi Sports, Lompoc FB History Highlights (2015)</a> · <a href="https://keyt.com/?p=72322" rel="nofollow">KEYT, Lompoc Braves football tradition</a> · <a href="https://en.wikipedia.org/wiki/Napoleon_Kaufman" rel="nofollow">Wikipedia, Napoleon Kaufman</a> · <a href="https://www.pro-football-reference.com/years/1995/draft.htm" rel="nofollow">Pro-Football-Reference, 1995 NFL draft</a>. The pictures are illustrations, not photographs, and show no real player.</p></div>`

const contentEs = `<p>El primer partido reportado de fútbol americano de Lompoc High fue en 1921. El primer título CIF de la escuela tardó hasta 1990, y en 1989 los Braves se quedaron a tres puntos. Un año después, un corredor llamado Napoleon Kaufman los trajo de vuelta, y Lompoc por fin ganó uno. Lo contamos en un <a href="${REEL}" rel="nofollow">video corto</a> esta semana; esta es la versión larga, con marcadores y fuentes.</p>
${fig("heartbreak", "1989: la primera final en la historia del estado entre dos equipos 13-0. " + ILL_ES)}

<h2>1989 · Trece y cero, los dos</h2>
<p>Los Braves de 1989 llegaron invictos a la final de la División VII de la Sección Sur del CIF, igual que su rival, Serra de Gardena. Cal-Hi Sports, que cubrió el partido en El Camino College, lo llama el primer partido en la historia de California entre dos equipos 13-0. Kaufman estaba en tercer año. Serra ganó 34-31.</p>

<h2>1990 · Kaufman los trae de vuelta</h2>
${fig("kaufman", "Napoleon Kaufman, corredor, Lompoc High. " + ILL_ES)}
<p>En el último año de Kaufman, en la final de la División VII de la Sección Sur del CIF, el equipo del entrenador Dick Barrett ganó 12-7 y terminó 13-1: el primer título CIF en la historia de la escuela. (Cal-Hi Sports nombra al rival de 1990 como Arroyo de El Monte; un lector lo corrigió a Arroyo Grande, así que dejamos fuera el nombre del rival y nos quedamos con el marcador.)</p>
${fig("title", "12-7: el primer título CIF de Lompoc. " + ILL_ES)}

<h2>Jugador del año del estado, y luego la NFL</h2>
${fig("honors", "1990, jugador del año del estado; 1995, primera ronda. Nuestro gráfico sobre una ilustración.")}
<p>Después de la temporada de 1990, Kaufman fue nombrado Jugador del Año de fútbol americano de preparatoria de California por Cal-Hi Sports. Luego brilló en la Universidad de Washington, y los Oakland Raiders lo eligieron con la selección 18 de la primera ronda del draft de la NFL de 1995. Jugó seis temporadas, todas con los Raiders, y después fue ministro y entrenador de fútbol americano de preparatoria en el Área de la Bahía.</p>

<h2>Hoy · Cinco títulos</h2>
${fig("today", "Cinco títulos CIF; partidos en casa en el Huyck Stadium. " + ILL_ES)}
<p>Ese equipo de 1990 abrió el camino. El fútbol americano de Lompoc High ya tiene cinco títulos de la Sección Sur del CIF, entre ellos los de 2002 y 2003 seguidos y el equipo de 2011 que terminó 14-0, el mejor récord de la escuela. Los Braves han jugado 13 finales. Los partidos en casa son en el <a href="/es/football">Huyck Stadium</a>, y nuestra página de fútbol tiene el calendario, los marcadores y las alertas de partido.</p>

<h2>Con el apoyo de miembros de Lompoc Locals</h2>
<p>El video terminó con dos negocios de Lompoc que no pueden faltar en día de partido: <a href="/es/biz/paisano-s-family-barbershop">Paisano's Family Barbershop</a> en V Street, y <a href="/es/biz/vargas-jewelers-trophies-awards">Vargas Jewelers Trophies &amp; Awards</a> en North H Street, que hacen los trofeos y graban las placas.</p>

${faqHtml("Respuestas rápidas", qaEs)}${ld(faqLd(qaEs))}

<div class="not-prose my-8 rounded-2xl border border-primary/20 bg-accent p-6">
<p class="text-lg font-bold text-accent-foreground">Más Lompoc, cada lunes</p>
<p class="mt-1 text-sm text-accent-foreground/85">Un correo por semana con los eventos, los marcadores, los lugares nuevos e historias como esta. Gratis, sin spam, cancela cuando quieras.</p>
<p class="mt-3"><a href="/es/subscribe?src=story-kaufman" class="inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground no-underline">Quiero el correo del lunes →</a></p>
</div>
<div class="sources"><p>Fuentes: <a href="https://www.calhisports.com/2015/07/30/lompoc-fb-history-highlights/" rel="nofollow">Cal-Hi Sports, Lompoc FB History Highlights (2015)</a> · <a href="https://keyt.com/?p=72322" rel="nofollow">KEYT, la tradición del fútbol de los Lompoc Braves</a> · <a href="https://en.wikipedia.org/wiki/Napoleon_Kaufman" rel="nofollow">Wikipedia, Napoleon Kaufman</a> · <a href="https://www.pro-football-reference.com/years/1995/draft.htm" rel="nofollow">Pro-Football-Reference, draft de la NFL de 1995</a>. Las imágenes son ilustraciones, no fotografías, y no muestran a ningún jugador real.</p></div>`

const row = {
  title: "Lompoc's First Title: Napoleon Kaufman and the 1990 Braves",
  excerpt: "In 1989 Lompoc lost the first California title game between two 13-0 teams, 34-31. In 1990 Napoleon Kaufman's Braves came back and won the school's first CIF title, 12-7. The scores, the honors and the sources.",
  titleEs: "El primer título de Lompoc: Napoleon Kaufman y los Braves de 1990",
  excerptEs: "En 1989 Lompoc perdió 34-31 la primera final de California entre dos equipos 13-0. En 1990 los Braves de Napoleon Kaufman regresaron y ganaron el primer título CIF de la escuela, 12-7. Marcadores, premios y fuentes.",
  meta: "Lompoc High's first CIF football title came in 1990: Napoleon Kaufman's Braves went 13-1 and won 12-7, a year after losing 34-31 in the first state final between two 13-0 teams.",
  metaEs: "El primer título CIF de fútbol de Lompoc High llegó en 1990: los Braves de Napoleon Kaufman terminaron 13-1 y ganaron 12-7, un año después de perder 34-31 la primera final entre dos equipos 13-0.",
}
const tags = ["history", "football", "lompoc high", "braves", "napoleon kaufman", "legends", "video", "topic:history"]
const sources = [
  { name: "Cal-Hi Sports: Lompoc FB History Highlights (2015)", url: "https://www.calhisports.com/2015/07/30/lompoc-fb-history-highlights/", kind: "outlet" },
  { name: "KEYT: Lompoc Braves football tradition", url: "https://keyt.com/?p=72322", kind: "outlet" },
  { name: "Wikipedia: Napoleon Kaufman", url: "https://en.wikipedia.org/wiki/Napoleon_Kaufman", kind: "reference" },
  { name: "Pro-Football-Reference: 1995 NFL draft", url: "https://www.pro-football-reference.com/years/1995/draft.htm", kind: "reference" },
]
if (dry) {
  console.log("DRY RUN, nothing written.", existing ? `existing row ${existing.id}` : "no existing row", "\ncover:", imageUrl, "\nimages:", urls)
  console.log("EN words:", content.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length, "ES words:", contentEs.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length)
  console.log(row.title, "\n", row.titleEs, "\nmeta", row.meta.length, "chars; meta es", row.metaEs.length, "chars")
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

// Story: Slick Six (SLC-6), the Vandenberg pad near Lompoc rebuilt for the space shuttle that never launched a shuttle
// (companion to the Dec 17 2026 3D video). Facts + sources = content/social/video/out/slick-six-dec17/notes.txt.
// Graphics = the video's own frames (3D terrain and imagery © Mapbox © Maxar) with our own shuttle illustration (not a photo).
// Draft: node --env-file=.env.local scripts/blog/slick-six-shuttle-vandenberg.mjs
// Publish (after the video is posted): REEL=<instagram reel url> PUBLISH=1 node --env-file=.env.local scripts/blog/slick-six-shuttle-vandenberg.mjs
import { readFileSync } from "node:fs"
import { put } from "@vercel/blob"
import { neon } from "@neondatabase/serverless"
const sql = neon(process.env.DATABASE_URL)
const SLUG = "slick-six-shuttle-vandenberg"
const DIR = "content/social/video/out/slick-six-dec17/web"
const COVER = "content/blog/covers/slick-six-shuttle-vandenberg.jpg"
const REEL = process.env.REEL || "https://www.instagram.com/lompoclocals/"
const publish = process.env.PUBLISH === "1"
if (publish && !process.env.REEL) throw new Error("set REEL to the posted reel url before publishing")
const [existing] = await sql`select id, image_url, content from blog_posts where slug = ${SLUG}`
const want = ["coast", "pad", "enterprise", "calendar", "cancelled", "empty"]
const urls = {}
for (const k of want) {
  const m = existing?.content?.match(new RegExp(`https://[^"]+/blog/slick-six-${k}-[^"]+\\.jpg`))
  urls[k] = m ? m[0] : (await put(`blog/slick-six-${k}.jpg`, readFileSync(`${DIR}/${k}.jpg`), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url
}
const imageUrl = existing?.image_url ?? (await put("blog/slick-six-shuttle-vandenberg-cover.jpg", readFileSync(COVER), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url
const fig = (k, cap) => `<figure><img src="${urls[k]}" alt="${cap.replace(/"/g, "&quot;")}" loading="lazy"><figcaption>${cap}</figcaption></figure>`
const VID = "Frame from our 3D video (terrain and imagery © Mapbox © Maxar)"
const VID_ES = "Cuadro de nuestro video 3D (terreno e imágenes © Mapbox © Maxar)"
const ILL = "The shuttle is our illustration, not a photograph"
const ILL_ES = "El transbordador es una ilustración nuestra, no una fotografía"
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`
const faqHtml = (title, qa) => `<h2>${title}</h2>` + qa.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join("")
const faqLd = (qa) => ({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: qa.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a.replace(/<[^>]+>/g, "") } })) })

const qa = [
  ["What is Slick Six?", "Slick Six is the nickname of Space Launch Complex 6 (SLC-6), a launch pad at the south end of Vandenberg Space Force Base, on the coast southwest of Lompoc. In the 1980s it was rebuilt to launch the Space Shuttle."],
  ["Did a space shuttle ever launch from Vandenberg?", "No. The shuttle Enterprise, a test orbiter, stood on the pad in 1985 for fit checks, but no shuttle ever launched from SLC-6. The West Coast shuttle program was cancelled after the Challenger accident in January 1986."],
  ["When was the first Vandenberg shuttle launch supposed to be?", "The first West Coast mission, STS-62-A, was scheduled for October 15, 1986. Earlier plans had aimed for the summer of 1986. After Challenger, it never flew."],
  ["How much did the shuttle pad at Vandenberg cost?", "Billions of dollars. Published figures differ, so we do not quote a single number; every source we checked agrees it ran into the billions."],
  ["Can I visit SLC-6?", "No. SLC-6 is inside Vandenberg Space Force Base and is not open to the public."],
]
const qaEs = [
  ["¿Qué es Slick Six?", "Slick Six es el apodo del Complejo de Lanzamiento Espacial 6 (SLC-6), una plataforma en el extremo sur de la Base de la Fuerza Espacial Vandenberg, en la costa al suroeste de Lompoc. En los años 80 se reconstruyó para lanzar el transbordador espacial."],
  ["¿Algún transbordador despegó desde Vandenberg?", "No. El transbordador Enterprise, un orbitador de prueba, estuvo en la plataforma en 1985 para pruebas de ajuste, pero ningún transbordador despegó jamás desde SLC-6. El programa de la Costa Oeste se canceló después del accidente del Challenger en enero de 1986."],
  ["¿Cuándo iba a ser el primer lanzamiento desde Vandenberg?", "La primera misión de la Costa Oeste, STS-62-A, estaba programada para el 15 de octubre de 1986. Planes anteriores apuntaban al verano de 1986. Después del Challenger, nunca voló."],
  ["¿Cuánto costó la plataforma del transbordador en Vandenberg?", "Miles de millones de dólares. Las cifras publicadas no coinciden, así que no damos un solo número; todas las fuentes que revisamos coinciden en que fueron miles de millones."],
  ["¿Se puede visitar SLC-6?", "No. SLC-6 está dentro de la Base de la Fuerza Espacial Vandenberg y no está abierto al público."],
]

const content = `<p>A space shuttle once stood near Lompoc, and it never took off. On the coast at the south end of Vandenberg there is a launch pad the Air Force rebuilt for the shuttle in the 1980s. The crews called it Slick Six. We flew down the coast to it in 3D for a <a href="${REEL}" rel="nofollow">short video</a> this week; this is the longer version, with the dates and the sources.</p>
${fig("coast", "Flying south down Lompoc's coast toward Vandenberg's launch pads. " + VID)}

<h2>Slick Six · rebuilt for the shuttle</h2>
${fig("pad", "Space Launch Complex 6, at the south end of Vandenberg. " + VID)}
<p>Space Launch Complex 6, "Slick Six", sits in the hills above the ocean at the southern end of the base. It was first built in the 1960s for an earlier Air Force program that was cancelled before it flew. Then it was rebuilt to launch the Space Shuttle into polar orbit, something the shuttle could not do from Florida. The conversion cost billions of dollars. Published figures do not agree on the exact amount, so we leave it at that.</p>

<h2>1985 · Enterprise on the pad</h2>
${fig("enterprise", "Enterprise on SLC-6 in 1985. " + ILL + ". " + VID)}
<p>In 1985 the test orbiter Enterprise was brought to Vandenberg and stacked on Slick Six for fit checks and practice assembly. It is the only shuttle that ever stood on a Vandenberg pad.</p>

<h2>October 1986 · The launch that never came</h2>
${fig("calendar", "The first West Coast launch was set for October 1986. " + VID)}
<p>The first West Coast mission, STS-62-A, was on the calendar. Early plans aimed for the summer of 1986; by the end it was set for October 15, 1986.</p>
${fig("cancelled", "Then came Challenger. " + VID)}
<p>In January 1986 the shuttle Challenger was lost. The flight schedule was wiped clean, military flights were moved off the shuttle, and the West Coast shuttle program was cancelled. By 1989 it was officially over. No shuttle ever launched from Slick Six.</p>

<h2>Slick Six since</h2>
${fig("empty", "The empty pad, with the coast behind it. " + VID)}
<p>Other rockets later flew from the pad, and today the base launches more often than it has in decades. For more on the base next door, see our <a href="/blog/history-of-lompoc-california">history of Lompoc</a>.</p>

<h2>New to the base?</h2>
<p>The video ended with Lompoc Locals members, starting with one who helps families settle in: <a href="/biz/empire-real-estate-group-maressa-the-realtor">Dr. Maressa Martinez of Empire Real Estate Group</a>, a Lompoc realtor. If your orders just brought you to Vandenberg, start there.</p>
<p>Fixing up the new place? <a href="/biz/clark-builders-inc">Clark Builders, Inc.</a> remodels kitchens, baths and whole homes in Lompoc. And for every job site, <a href="/biz/west-coast-industries">West Coast Industries</a> rents and services portable restrooms from its yard on North 8th Street.</p>

${faqHtml("Quick answers", qa)}${ld(faqLd(qa))}

<div class="not-prose my-8 rounded-2xl border border-primary/20 bg-accent p-6">
<p class="text-lg font-bold text-accent-foreground">More Lompoc, every Monday</p>
<p class="mt-1 text-sm text-accent-foreground/85">One email a week with the events, the new places and the stories like this one. Free, no spam, unsubscribe anytime.</p>
<p class="mt-3"><a href="/subscribe?src=story-slick-six" class="inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground no-underline">Get the Monday email →</a></p>
</div>
<div class="sources"><p>Sources: <a href="https://spaceflightnow.com/2016/02/08/astronaut-interview-30-years-after-the-hopes-of-a-west-coast-space-shuttle/" rel="nofollow">Spaceflight Now, "30 years after the hopes of a West Coast space shuttle"</a> · <a href="https://www.space.com/10644-california-launch-pad-history-shuttles-rockets.html" rel="nofollow">Space.com, "From Shuttles to Rockets: Long History for Calif. Launch Pad"</a> · <a href="https://jalopnik.com/the-space-shuttle-s-military-launch-complex-in-californ-1710303170" rel="nofollow">Jalopnik, "The Space Shuttle's Military Launch Complex In California That Never Was"</a> · <a href="https://en.wikipedia.org/wiki/Vandenberg_Space_Launch_Complex_6" rel="nofollow">Wikipedia, Vandenberg Space Launch Complex 6</a>. 3D terrain and imagery © Mapbox © Maxar, © OpenStreetMap contributors. The shuttle in our pictures is an illustration, not a photograph.</p></div>`

const contentEs = `<p>Un transbordador espacial estuvo una vez cerca de Lompoc, y nunca despegó. En la costa, en el extremo sur de Vandenberg, hay una plataforma de lanzamiento que la Fuerza Aérea reconstruyó para el transbordador en los años 80. Le decían Slick Six. Esta semana volamos por la costa hasta ella en 3D para un <a href="${REEL}" rel="nofollow">video corto</a>; esta es la versión larga, con fechas y fuentes.</p>
${fig("coast", "Volando al sur por la costa de Lompoc hacia las plataformas de Vandenberg. " + VID_ES)}

<h2>Slick Six · reconstruida para el transbordador</h2>
${fig("pad", "El Complejo de Lanzamiento Espacial 6, en el extremo sur de Vandenberg. " + VID_ES)}
<p>El Complejo de Lanzamiento Espacial 6, "Slick Six", está en las colinas sobre el mar, en el extremo sur de la base. Se construyó primero en los años 60 para otro programa de la Fuerza Aérea que se canceló antes de volar. Después se reconstruyó para lanzar el transbordador a órbita polar, algo que no se podía hacer desde Florida. La conversión costó miles de millones de dólares. Las cifras publicadas no coinciden en el monto exacto, así que lo dejamos así.</p>

<h2>1985 · El Enterprise en la plataforma</h2>
${fig("enterprise", "El Enterprise en SLC-6 en 1985. " + ILL_ES + ". " + VID_ES)}
<p>En 1985 el orbitador de prueba Enterprise llegó a Vandenberg y se montó en Slick Six para pruebas de ajuste y ensayos de ensamblaje. Es el único transbordador que estuvo en una plataforma de Vandenberg.</p>

<h2>Octubre de 1986 · El lanzamiento que nunca llegó</h2>
${fig("calendar", "El primer lanzamiento de la Costa Oeste estaba programado para octubre de 1986. " + VID_ES)}
<p>La primera misión de la Costa Oeste, STS-62-A, ya tenía fecha. Los primeros planes apuntaban al verano de 1986; al final quedó para el 15 de octubre de 1986.</p>
${fig("cancelled", "Luego vino el Challenger. " + VID_ES)}
<p>En enero de 1986 se perdió el transbordador Challenger. El calendario de vuelos se borró, los vuelos militares salieron del transbordador y el programa de la Costa Oeste se canceló. Para 1989 había terminado oficialmente. Ningún transbordador despegó jamás desde Slick Six.</p>

<h2>Slick Six después</h2>
${fig("empty", "La plataforma vacía, con la costa detrás. " + VID_ES)}
<p>Más tarde otros cohetes volaron desde la plataforma, y hoy la base lanza más seguido que en décadas. Para saber más del pueblo junto a la base, lee nuestra <a href="/es/blog/history-of-lompoc-california">historia de Lompoc</a>.</p>

<h2>¿Recién llegado a la base?</h2>
<p>El video terminó con miembros de Lompoc Locals, empezando por una que ayuda a las familias a instalarse: <a href="/es/biz/empire-real-estate-group-maressa-the-realtor">la Dra. Maressa Martinez de Empire Real Estate Group</a>, agente de bienes raíces en Lompoc. Si tus órdenes te acaban de traer a Vandenberg, empieza ahí.</p>
<p>¿Arreglando la casa nueva? <a href="/es/biz/clark-builders-inc">Clark Builders, Inc.</a> remodela cocinas, baños y casas completas en Lompoc. Y para cada obra, <a href="/es/biz/west-coast-industries">West Coast Industries</a> renta y da servicio a baños portátiles desde su patio en la calle North 8th.</p>

${faqHtml("Respuestas rápidas", qaEs)}${ld(faqLd(qaEs))}

<div class="not-prose my-8 rounded-2xl border border-primary/20 bg-accent p-6">
<p class="text-lg font-bold text-accent-foreground">Más Lompoc, cada lunes</p>
<p class="mt-1 text-sm text-accent-foreground/85">Un correo por semana con los eventos, los lugares nuevos y historias como esta. Gratis, sin spam, cancela cuando quieras.</p>
<p class="mt-3"><a href="/es/subscribe?src=story-slick-six" class="inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground no-underline">Quiero el correo del lunes →</a></p>
</div>
<div class="sources"><p>Fuentes: <a href="https://spaceflightnow.com/2016/02/08/astronaut-interview-30-years-after-the-hopes-of-a-west-coast-space-shuttle/" rel="nofollow">Spaceflight Now</a> · <a href="https://www.space.com/10644-california-launch-pad-history-shuttles-rockets.html" rel="nofollow">Space.com</a> · <a href="https://jalopnik.com/the-space-shuttle-s-military-launch-complex-in-californ-1710303170" rel="nofollow">Jalopnik</a> · <a href="https://en.wikipedia.org/wiki/Vandenberg_Space_Launch_Complex_6" rel="nofollow">Wikipedia, Vandenberg Space Launch Complex 6</a>. Terreno e imágenes 3D © Mapbox © Maxar, © colaboradores de OpenStreetMap. El transbordador en nuestras imágenes es una ilustración, no una fotografía.</p></div>`

const row = {
  title: "Slick Six: The Space Shuttle Pad Near Lompoc That Never Launched a Shuttle",
  excerpt: "Vandenberg's SLC-6 was rebuilt for the space shuttle. Enterprise stood on it in 1985 and the first launch was set for October 1986. Then came Challenger. Dates and sources.",
  titleEs: "Slick Six: la plataforma del transbordador cerca de Lompoc que nunca lanzó un transbordador",
  excerptEs: "El SLC-6 de Vandenberg se reconstruyó para el transbordador. El Enterprise estuvo ahí en 1985 y el primer lanzamiento estaba programado para octubre de 1986. Luego vino el Challenger. Fechas y fuentes.",
  meta: "Slick Six (SLC-6) at Vandenberg, near Lompoc, was rebuilt for the space shuttle. Enterprise stood there in 1985; the first launch was set for October 15, 1986. After Challenger, no shuttle ever flew from it.",
  metaEs: "Slick Six (SLC-6) en Vandenberg, cerca de Lompoc, se reconstruyó para el transbordador. El Enterprise estuvo ahí en 1985; el primer lanzamiento era el 15 de octubre de 1986. Tras el Challenger, nunca despegó un transbordador.",
}
const tags = ["history", "vandenberg", "space shuttle", "slc-6", "space", "video", "topic:history"]
const sources = [
  { name: "Spaceflight Now: 30 years after the hopes of a West Coast space shuttle", url: "https://spaceflightnow.com/2016/02/08/astronaut-interview-30-years-after-the-hopes-of-a-west-coast-space-shuttle/", kind: "outlet" },
  { name: "Space.com: From Shuttles to Rockets, Long History for Calif. Launch Pad", url: "https://www.space.com/10644-california-launch-pad-history-shuttles-rockets.html", kind: "outlet" },
  { name: "Jalopnik: The Space Shuttle's Military Launch Complex In California That Never Was", url: "https://jalopnik.com/the-space-shuttle-s-military-launch-complex-in-californ-1710303170", kind: "outlet" },
  { name: "Wikipedia: Vandenberg Space Launch Complex 6", url: "https://en.wikipedia.org/wiki/Vandenberg_Space_Launch_Complex_6", kind: "reference" },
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

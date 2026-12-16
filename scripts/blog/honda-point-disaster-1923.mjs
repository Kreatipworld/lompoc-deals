// Story: the Honda Point disaster, Sept 8 1923, off today's Vandenberg coast (companion to the Dec 16 2026 3D video).
// Facts + sources = content/social/video/out/honda-point-dec16/notes.txt. Graphics = the video's own frames (3D terrain from
// Mapbox/Maxar, ship track marked as an illustration) + two 1923 U.S. Navy photographs from the National Archives (public domain).
// Draft: node --env-file=.env.local scripts/blog/honda-point-disaster-1923.mjs
// Publish (after the video is posted): REEL=<instagram reel url> PUBLISH=1 node --env-file=.env.local scripts/blog/honda-point-disaster-1923.mjs
import { readFileSync } from "node:fs"
import { put } from "@vercel/blob"
import { neon } from "@neondatabase/serverless"
const sql = neon(process.env.DATABASE_URL)
const SLUG = "honda-point-disaster-1923-lompoc"
const DIR = "content/social/video/out/honda-point-dec16/web"
const COVER = "content/blog/covers/honda-point-disaster-1923-lompoc.jpg"
const REEL = process.env.REEL || "https://www.instagram.com/lompoclocals/"
const publish = process.env.PUBLISH === "1"
if (publish && !process.env.REEL) throw new Error("set REEL to the posted reel url before publishing")
const [existing] = await sql`select id, image_url, content from blog_posts where slug = ${SLUG}`
const want = ["column", "radio", "impact", "photo-chauncey", "photo-wrecks", "today", "propeller"]
const urls = {}
for (const k of want) {
  const m = existing?.content?.match(new RegExp(`https://[^"]+/blog/honda-point-${k}-[^"]+\\.jpg`))
  urls[k] = m ? m[0] : (await put(`blog/honda-point-${k}.jpg`, readFileSync(`${DIR}/${k}.jpg`), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url
}
const imageUrl = existing?.image_url ?? (await put("blog/honda-point-disaster-1923-cover.jpg", readFileSync(COVER), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url
const fig = (k, cap) => `<figure><img src="${urls[k]}" alt="${cap.replace(/"/g, "&quot;")}" loading="lazy"><figcaption>${cap}</figcaption></figure>`
const VID = "Frame from our 3D video (terrain and imagery © Mapbox © Maxar; the ship track is an illustration)"
const VID_ES = "Cuadro de nuestro video 3D (terreno e imágenes © Mapbox © Maxar; la ruta de los barcos es una ilustración)"
const NAV = "U.S. Navy photograph, 1923, National Archives (public domain)"
const NAV_ES = "Fotografía de la Marina de EE. UU., 1923, Archivos Nacionales (dominio público)"
const SITE = "https://www.lompoclocals.com"
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`
const faqHtml = (title, qa) => `<h2>${title}</h2>` + qa.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join("")
const faqLd = (qa) => ({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: qa.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a.replace(/<[^>]+>/g, "") } })) })

const qa = [
  ["What was the Honda Point disaster?", "On the night of September 8, 1923, seven U.S. Navy destroyers of Destroyer Squadron 11 ran onto the rocks at Honda Point (Point Pedernales), on the coast west of Lompoc. 23 sailors died and the seven ships were lost. It is the largest peacetime loss of U.S. Navy ships."],
  ["Where is Honda Point?", "On the coast of today's Vandenberg Space Force Base, about two miles north of Point Arguello and west of Lompoc. The site is on the base and its cliffs are closed because of erosion."],
  ["Which ships were lost at Honda Point?", "USS Delphy (the flagship), S. P. Lee, Young, Woodbury, Nicholas, Fuller and Chauncey. Farragut and Somers also touched the rocks but got free."],
  ["Why did the destroyers run aground?", "In fog and at 20 knots, the squadron navigated by dead reckoning and set aside radio direction-finder bearings from Point Arguello that showed it was farther north than believed. It turned east for the Santa Barbara Channel too early. Unusual currents, linked at the time to the Great Kantō earthquake in Japan a week earlier, are also cited."],
  ["Is there a Honda Point memorial in Lompoc?", "Yes. A propeller from USS Delphy has been on display since 1983 outside the Veterans Memorial Building, 100 E Locust Ave, Lompoc. A memorial with plaques also stands above the site on Vandenberg Space Force Base."],
]
const qaEs = [
  ["¿Qué fue el desastre de Honda Point?", "La noche del 8 de septiembre de 1923, siete destructores del Escuadrón de Destructores 11 de la Marina de EE. UU. chocaron contra las rocas de Honda Point (Point Pedernales), en la costa al oeste de Lompoc. Murieron 23 marinos y se perdieron los siete barcos. Es la mayor pérdida de barcos de la Marina de EE. UU. en tiempos de paz."],
  ["¿Dónde está Honda Point?", "En la costa de la actual Base de la Fuerza Espacial Vandenberg, unas dos millas al norte de Point Arguello y al oeste de Lompoc. El sitio está dentro de la base y sus acantilados están cerrados por la erosión."],
  ["¿Qué barcos se perdieron en Honda Point?", "El USS Delphy (el buque insignia), S. P. Lee, Young, Woodbury, Nicholas, Fuller y Chauncey. El Farragut y el Somers también tocaron las rocas, pero se liberaron."],
  ["¿Por qué encallaron los destructores?", "Con niebla y a 20 nudos, el escuadrón navegaba por estima y descartó las marcaciones de radio de la estación de Point Arguello, que lo ubicaban más al norte de lo que creía. Giró al este hacia el Canal de Santa Bárbara demasiado pronto. También se citan corrientes inusuales, atribuidas en su momento al gran terremoto de Kantō en Japón una semana antes."],
  ["¿Hay un monumento a Honda Point en Lompoc?", "Sí. Una hélice del USS Delphy está en exhibición desde 1983 frente al Veterans Memorial Building, 100 E Locust Ave, Lompoc. Arriba del sitio, dentro de la Base Vandenberg, hay además un memorial con placas."],
]
const box = (es) => es
  ? `<div class="not-prose my-8 rounded-2xl border border-primary/20 bg-accent p-6">
<p class="text-lg font-bold text-accent-foreground">Más Lompoc, cada lunes</p>
<p class="mt-1 text-sm text-accent-foreground/85">Un correo por semana con los eventos, los lugares nuevos y historias como esta. Gratis, sin spam, cancela cuando quieras.</p>
<p class="mt-3"><a href="/es/subscribe" class="inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground no-underline">Quiero el correo del lunes →</a></p>
</div>`
  : `<div class="not-prose my-8 rounded-2xl border border-primary/20 bg-accent p-6">
<p class="text-lg font-bold text-accent-foreground">More Lompoc, every Monday</p>
<p class="mt-1 text-sm text-accent-foreground/85">One email a week with the events, the new places and the stories like this one. Free, no spam, unsubscribe anytime.</p>
<p class="mt-3"><a href="/subscribe" class="inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground no-underline">Get the Monday email →</a></p>
</div>`
const SOURCES = `<a href="https://www.history.navy.mil/research/library/online-reading-room/title-list-alphabetically/h/honda-pedernales-point-california-disaster-8-september-1923.html" rel="nofollow">Naval History and Heritage Command, "Honda (Pedernales) Point, California, Disaster, 8 September 1923"</a> · <a href="https://www.vandenberg.spaceforce.mil/News/Article-Display/Article/3520224/vandenberg-commemorates-100th-anniversary-of-honda-point-shipwreck-tragedy/" rel="nofollow">Vandenberg Space Force Base, "Vandenberg Commemorates 100th Anniversary of Honda Point Shipwreck Tragedy" (2023)</a> · <a href="https://destroyerhistory.org/flushdeck/honda/" rel="nofollow">Destroyer History Foundation, "Tragedy at Honda"</a> · <a href="https://www.legion.org/memorials/united-states/california/point-pedernaleshonda-point-memorial" rel="nofollow">The American Legion, Point Pedernales/Honda Point Memorial (Lompoc)</a> · Charles A. Lockwood and Hans Christian Adamson, <em>Tragedy at Honda</em> (1960) · <a href="https://en.wikipedia.org/wiki/Honda_Point_disaster" rel="nofollow">Wikipedia, Honda Point disaster</a>`

const content = `<p>On a foggy, moonless Saturday night in 1923, the U.S. Navy lost more ships in five minutes than it would lose at Pearl Harbor eighteen years later. It happened on the coast west of Lompoc, at a point the Spanish had named for its rocks. We flew a <a href="${REEL}" rel="nofollow">3D video</a> down that coast this week; this is the longer story, with the times, the names and the sources.</p>
${fig("column", "Destroyer Squadron 11 steaming south past Lompoc's coast, 8:55 PM. " + VID)}

<h2>A fast run south</h2>
<p>On the morning of September 8, 1923, the fourteen destroyers of Destroyer Squadron 11 left San Francisco Bay for San Diego. All were Clemson-class ships less than five years old. The run was a high-speed exercise under simulated wartime conditions: 20 knots, close formation, a column led by the flagship <strong>USS Delphy</strong>. The squadron's commander was Captain Edward H. Watson; Delphy's captain, Lieutenant Commander Donald T. Hunter, was also acting as navigator for the whole column.</p>

<h2>Dead reckoning against the radio</h2>
${fig("radio", "The radio direction-finder station at Point Arguello and the column, 8:58 PM. " + VID)}
<p>With no land in sight since the morning, Hunter navigated by dead reckoning: compass headings, speed and time. The ships did have radio direction-finding, and Delphy exchanged signals with the station at Point Arguello, but the technology was new in 1923 and Hunter set most of the bearings aside as unreliable. They were right: the squadron was several miles farther north and east than the navigator believed. Unusual currents, blamed at the time on the Great Kantō earthquake that had struck Japan a week earlier, may have added to the error.</p>

<h2>9:05 PM at Honda</h2>
${fig("impact", "9:05 PM: the seven ships lost at Honda Point. " + VID)}
<p>At 9:00 PM the column turned east, onto course 095, expecting the open water of the Santa Barbara Channel. It was still north of Point Arguello. Inside a fog bank, at 20 knots, Delphy ran onto the rocks of Point Pedernales, known locally as Honda. In close order behind her came <strong>S. P. Lee, Young, Woodbury, Nicholas, Fuller and Chauncey</strong>. Farragut and Somers touched bottom and backed clear. At the rear, Commander Walter Roper had grown suspicious of the position and slowed his division; those ships never reached the rocks.</p>
${fig("photo-chauncey", "USS Chauncey on the rocks at Honda. " + NAV)}
<p>Twenty-three sailors died: three from Delphy and twenty from Young, which rolled onto her side before she could be abandoned. The rest of the men, 745 in all, came ashore that night or the next day. Doctors from Lompoc treated the injured, and the Southern Pacific, whose tracks ran along that coast, carried the survivors out.</p>
${fig("photo-wrecks", "The wrecks at Honda in the days after. " + NAV)}

<h2>What came after</h2>
<p>The surf broke the ships up over the following days, and all seven were struck from the Navy List on November 20, 1923. A court-martial found Captain Watson and Lieutenant Commander Hunter guilty of culpable inefficiency and negligence; Watson's leadership of the rescue and his acceptance of responsibility were widely respected all the same. In 1925 the Lighthouse Service put a radio beacon at Point Arguello and made its light far brighter. Fifty-five years after the wreck, the first GPS satellites were launched from Vandenberg, a short distance from the site.</p>

<h2>Where to see it today</h2>
${fig("today", "Honda Point today, on Vandenberg Space Force Base. " + VID)}
<p>Honda Point is inside Vandenberg Space Force Base, and the cliffs above the wrecks are off limits because the surf has undercut them. A memorial with plaques stands above the site, and the base marks the anniversary every September 8. The piece of the story anyone can visit is in town: <strong>USS Delphy's propeller</strong>, recovered from the wreck, has stood outside the <strong>Veterans Memorial Building at 100 E Locust Ave</strong> since 1983.</p>
${fig("propeller", "USS Delphy's propeller has been on display in Lompoc since 1983. Graphic from our video.")}
<p>For more of Lompoc's history, read <a href="/blog/five-people-who-made-lompoc">Five People Who Made Lompoc</a> and <a href="/blog/history-of-lompoc-california">The History of Lompoc, California</a>.</p>
${faqHtml("Quick answers", qa)}${ld(faqLd(qa))}
${box(false)}
<p>Own a business in Lompoc? <a href="/for-businesses">List it on Lompoc Locals</a>.</p>
<div class="sources"><p>Sources: ${SOURCES}. Photographs: U.S. Navy, 1923, via the National Archives (public domain). 3D frames: terrain and imagery © Mapbox © Maxar; the ship track is an illustration, not a survey.</p></div>`

const contentEs = `<p>Una noche de sábado de 1923, con niebla y sin luna, la Marina de EE. UU. perdió en cinco minutos más barcos de los que perdería en Pearl Harbor dieciocho años después. Pasó en la costa al oeste de Lompoc, en una punta que los españoles nombraron por sus rocas. Esta semana volamos un <a href="${REEL}" rel="nofollow">video 3D</a> por esa costa; esta es la historia larga, con las horas, los nombres y las fuentes.</p>
${fig("column", "El Escuadrón de Destructores 11 navegando al sur frente a la costa de Lompoc, 8:55 PM. " + VID_ES)}

<h2>Una carrera rápida al sur</h2>
<p>La mañana del 8 de septiembre de 1923, los catorce destructores del Escuadrón de Destructores 11 salieron de la bahía de San Francisco rumbo a San Diego. Todos eran de la clase Clemson y tenían menos de cinco años. El viaje era un ejercicio de alta velocidad en condiciones de guerra simulada: 20 nudos, formación cerrada y una columna encabezada por el buque insignia <strong>USS Delphy</strong>. Mandaba el escuadrón el capitán Edward H. Watson; el capitán del Delphy, el capitán de corbeta Donald T. Hunter, era además el navegante de toda la columna.</p>

<h2>La estima contra la radio</h2>
${fig("radio", "La estación radiogoniométrica de Point Arguello y la columna, 8:58 PM. " + VID_ES)}
<p>Sin ver tierra desde la mañana, Hunter navegaba por estima: rumbo, velocidad y tiempo. Los barcos tenían radiogoniometría y el Delphy intercambió señales con la estación de Point Arguello, pero en 1923 la tecnología era nueva y Hunter descartó la mayoría de las marcaciones por poco confiables. Eran correctas: el escuadrón estaba varias millas más al norte y al este de lo que creía el navegante. Corrientes inusuales, atribuidas en su momento al gran terremoto de Kantō que había sacudido Japón una semana antes, pudieron sumar al error.</p>

<h2>9:05 PM en Honda</h2>
${fig("impact", "9:05 PM: los siete barcos perdidos en Honda Point. " + VID_ES)}
<p>A las 9:00 PM la columna giró al este, a rumbo 095, esperando las aguas abiertas del Canal de Santa Bárbara. Seguía al norte de Point Arguello. Dentro de un banco de niebla y a 20 nudos, el Delphy chocó contra las rocas de Point Pedernales, conocida aquí como Honda. En formación cerrada detrás llegaron el <strong>S. P. Lee, Young, Woodbury, Nicholas, Fuller y Chauncey</strong>. El Farragut y el Somers tocaron fondo y lograron retroceder. Al final de la columna, el comandante Walter Roper desconfió de la posición y frenó su división; esos barcos nunca llegaron a las rocas.</p>
${fig("photo-chauncey", "El USS Chauncey sobre las rocas en Honda. " + NAV_ES)}
<p>Murieron veintitrés marinos: tres del Delphy y veinte del Young, que se volcó antes de poder abandonarlo. El resto de los hombres, 745 en total, llegó a tierra esa noche o al día siguiente. Médicos de Lompoc atendieron a los heridos, y el ferrocarril Southern Pacific, cuyas vías corrían por esa costa, sacó a los sobrevivientes.</p>
${fig("photo-wrecks", "Los restos en Honda en los días siguientes. " + NAV_ES)}

<h2>Lo que vino después</h2>
<p>El oleaje destrozó los barcos en los días siguientes, y los siete fueron dados de baja de la Marina el 20 de noviembre de 1923. Un consejo de guerra declaró culpables de ineficiencia y negligencia al capitán Watson y al capitán de corbeta Hunter; aun así, el liderazgo de Watson en el rescate y su forma de asumir la responsabilidad fueron muy respetados. En 1925 el Servicio de Faros instaló un radiofaro en Point Arguello y aumentó mucho la potencia de su luz. Cincuenta y cinco años después del naufragio, los primeros satélites GPS despegaron desde Vandenberg, a poca distancia del sitio.</p>

<h2>Dónde verlo hoy</h2>
${fig("today", "Honda Point hoy, dentro de la Base de la Fuerza Espacial Vandenberg. " + VID_ES)}
<p>Honda Point está dentro de la Base Vandenberg, y los acantilados sobre los restos están cerrados porque el mar los ha socavado. Arriba del sitio hay un memorial con placas, y la base recuerda el aniversario cada 8 de septiembre. La parte de la historia que cualquiera puede visitar está en el pueblo: la <strong>hélice del USS Delphy</strong>, recuperada del naufragio, está frente al <strong>Veterans Memorial Building, en 100 E Locust Ave</strong>, desde 1983.</p>
${fig("propeller", "La hélice del USS Delphy está en exhibición en Lompoc desde 1983. Gráfico de nuestro video.")}
<p>Para más historia de Lompoc, lee <a href="/es/blog/five-people-who-made-lompoc">Cinco personas que hicieron Lompoc</a> y <a href="/es/blog/history-of-lompoc-california">La historia de Lompoc, California</a>.</p>
${faqHtml("Respuestas rápidas", qaEs)}${ld(faqLd(qaEs))}
${box(true)}
<p>¿Tienes un negocio en Lompoc? <a href="/es/for-businesses">Ponlo en Lompoc Locals</a>.</p>
<div class="sources"><p>Fuentes: ${SOURCES}. Fotografías: Marina de EE. UU., 1923, vía los Archivos Nacionales (dominio público). Cuadros 3D: terreno e imágenes © Mapbox © Maxar; la ruta de los barcos es una ilustración, no un levantamiento.</p></div>`

const row = {
  title: "The Honda Point Disaster: Seven Navy Destroyers Lost Off Lompoc in 1923",
  excerpt: "On September 8, 1923, Destroyer Squadron 11 turned east too soon in the fog and seven destroyers hit the rocks at Honda Point, west of Lompoc. 23 sailors died. The times, the names, the photos and where to see Delphy's propeller in town.",
  titleEs: "El desastre de Honda Point: siete destructores de la Marina perdidos frente a Lompoc en 1923",
  excerptEs: "El 8 de septiembre de 1923, el Escuadrón de Destructores 11 giró al este demasiado pronto en la niebla y siete destructores chocaron contra las rocas de Honda Point, al oeste de Lompoc. Murieron 23 marinos. Las horas, los nombres, las fotos y dónde ver la hélice del Delphy en el pueblo.",
  meta: "The Honda Point disaster, Sept 8, 1923: seven U.S. Navy destroyers wrecked at Point Pedernales on today's Vandenberg coast near Lompoc; 23 sailors died. Ships, causes, 1923 photos and the USS Delphy propeller in Lompoc.",
  metaEs: "El desastre de Honda Point, 8 de septiembre de 1923: siete destructores de la Marina naufragaron en Point Pedernales, en la costa de Vandenberg cerca de Lompoc; murieron 23 marinos. Barcos, causas, fotos de 1923 y la hélice del USS Delphy en Lompoc.",
}
const tags = ["history", "honda point", "vandenberg", "navy", "veterans", "topic:history", "video"]
const sources = [
  { name: "Naval History and Heritage Command: Honda (Pedernales) Point Disaster, 8 September 1923", url: "https://www.history.navy.mil/research/library/online-reading-room/title-list-alphabetically/h/honda-pedernales-point-california-disaster-8-september-1923.html", kind: "primary" },
  { name: "Vandenberg SFB: 100th anniversary of the Honda Point shipwreck (2023)", url: "https://www.vandenberg.spaceforce.mil/News/Article-Display/Article/3520224/vandenberg-commemorates-100th-anniversary-of-honda-point-shipwreck-tragedy/", kind: "primary" },
  { name: "Destroyer History Foundation: Tragedy at Honda", url: "https://destroyerhistory.org/flushdeck/honda/", kind: "outlet" },
  { name: "The American Legion: Point Pedernales/Honda Point Memorial, Lompoc", url: "https://www.legion.org/memorials/united-states/california/point-pedernaleshonda-point-memorial", kind: "outlet" },
  { name: "Wikipedia: Honda Point disaster", url: "https://en.wikipedia.org/wiki/Honda_Point_disaster", kind: "outlet" },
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
  const en = `<p><strong>Related:</strong> <a href="/blog/${SLUG}">The Honda Point disaster</a>: seven Navy destroyers lost off Lompoc on September 8, 1923, with the 1923 photos and where to see Delphy's propeller.</p>`
  const es = `<p><strong>Relacionado:</strong> <a href="/es/blog/${SLUG}">El desastre de Honda Point</a>: siete destructores de la Marina perdidos frente a Lompoc el 8 de septiembre de 1923, con las fotos y dónde ver la hélice del Delphy.</p>`
  const ins = (html, block) => html.includes('<div class="sources">') ? html.replace('<div class="sources">', block + '<div class="sources">') : html + block
  for (const slug of ["history-of-lompoc-california", "five-people-who-made-lompoc"]) {
    const [p] = await sql`select id, content, content_es from blog_posts where slug = ${slug}`
    if (!p || p.content.includes(`/blog/${SLUG}`)) { console.log("skip", slug); continue }
    await sql`update blog_posts set content = ${ins(p.content, en)}, content_es = ${p.content_es ? ins(p.content_es, es) : p.content_es}, updated_at = now() where id = ${p.id}`
    console.log("linked", slug)
  }
}

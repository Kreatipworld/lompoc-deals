// Story: the Lompoc Trails grand opening (Sat Dec 19 2026). Facts from the host flyer (Lompoc Trails IG), Noozhawk Dec 14 2026 (Hartmann's office),
// Supervisor Hartmann's IG post and lompochikeandbike.com; the climb numbers are ours (Mapbox terrain data along the OpenStreetMap Bodger path).
// Cover = a frame of our own 3D render. No owner names. Run (draft): node --env-file=.env.local scripts/blog/lompoc-trails-grand-opening-2026.mjs
// Publish: PUBLISH=1 node --env-file=.env.local scripts/blog/lompoc-trails-grand-opening-2026.mjs
import { readFileSync } from "node:fs"
import { put } from "@vercel/blob"
import { neon } from "@neondatabase/serverless"
const sql = neon(process.env.DATABASE_URL)
const SLUG = "lompoc-trails-grand-opening-bodger-trail-2026"
const COVER = "content/blog/covers/lompoc-trails-grand-opening-2026.jpg"
const REEL = "https://www.instagram.com/reel/Dg_mozVMyQr/"
const SRC = `<div class="sources"><p>Sources: <a href="https://www.noozhawk.com/expanded-bodger-trail-network-gets-its-day-in-the-sun-with-grand-opening-dec-19/" rel="nofollow">Noozhawk, Dec 14 2026</a> (for Supervisor Hartmann's office) · <a href="https://www.lompochikeandbike.com/" rel="nofollow">Lompoc Trails (lompoctrails.com)</a> and the event flyer · <a href="https://www.instagram.com/joanhartmann3d/" rel="nofollow">Supervisor Joan Hartmann on Instagram</a>. Climb figures: Lompoc Locals, from Mapbox terrain data along the Bodger Trail path mapped in OpenStreetMap.</p></div>`
const SRC_ES = SRC.replace("Sources:", "Fuentes:").replace("for Supervisor Hartmann's office", "de la oficina de la supervisora Hartmann").replace("and the event flyer", "y el volante del evento").replace("Climb figures: Lompoc Locals, from Mapbox terrain data along the Bodger Trail path mapped in OpenStreetMap.", "Cifras de la subida: Lompoc Locals, con datos de terreno de Mapbox sobre el trazo del Bodger Trail en OpenStreetMap.").replace("on Instagram", "en Instagram").replace("Noozhawk, Dec 14 2026", "Noozhawk, 14 de diciembre de 2026")

const content = `<p>Lompoc has a backyard most people have never walked. It starts where South Z Street runs out of pavement and climbs into the hills behind town, and this Saturday it gets more than four miles bigger.</p>
<p><strong>Saturday, December 19, 10 AM.</strong> The ribbon is cut at the Lompoc Trails parking lot, at the base of the Bodger Trail at the top of South Z Street. It is free and everyone is welcome: hikers, mountain bikers, kids, neighbors who just want to see what the fuss is about.</p>

<h2>What is opening</h2>
<p>The Bodger Trail already climbed from South Z Street to Lookout Point. The expansion adds more than four miles of new hiking and biking trails around it, with seven names on the map: <strong>Bodger Trail, Valley Vista, Sunset Ridge, Cornisa Blanca, Coffeeberry, Hidden Trail</strong> and <strong>Summit Spur</strong>. Together they turn one out-and-back climb into a network you can loop, link and come back to.</p>
<p>The trail itself is managed by Santa Barbara County Parks. The project was led by the Lompoc Valley Parks, Recreation and Pool Foundation and its Lompoc Trails Hike and Bike Committee, with Third District Supervisor Joan Hartmann's office behind it, and funding from the Santa Barbara Foundation, the Rotary Club of Lompoc, the Supervisor's office and community donors.</p>

<h2>Seven years of volunteer work</h2>
<p>None of this came from a contractor's truck. According to the committee, the network is the result of seven years of volunteer planning, permitting and trail building, weekend after weekend. Saturday's opening also starts the next chapter: Lompoc Trails is recruiting volunteers for the ongoing maintenance and stewardship of the new miles. If you want to be part of that, <a href="https://www.lompochikeandbike.com/" rel="nofollow">lompoctrails.com</a> is the place to sign up.</p>

<h2>How steep is it?</h2>
<p>We checked the elevation data along the section of the Bodger Trail that is already mapped. From the trailhead, that first 0.7 mile climbs about <strong>427 feet</strong>, from roughly 190 feet above sea level to just under 600. It is a real climb, the kind that earns the view of the whole valley at the top. Bring water, wear shoes with grip, and give yourself a little more time than the mileage suggests.</p>

<h2>Saturday, step by step</h2>
<ul>
<li><strong>When:</strong> Saturday, December 19, 2026, 10 AM.</li>
<li><strong>Where:</strong> Lompoc Trails parking lot, base of the Bodger Trail, top of South Z Street, Lompoc.</li>
<li><strong>Cost:</strong> free.</li>
<li><strong>Who:</strong> everyone. Hikers and mountain bikers share these trails.</li>
<li><strong>Details and volunteering:</strong> <a href="https://www.lompochikeandbike.com/" rel="nofollow">lompoctrails.com</a>.</li>
</ul>
<p>We flew the hills in 3D for this one; <a href="${REEL}" rel="nofollow">watch the 30-second video</a> to see where the trailhead sits above town.</p>

<h2>Why this matters</h2>
<p>Lompoc has always had the hills; it has not always had a way into them. A trail network you can reach on foot from a neighborhood street changes a Saturday morning for a lot of families, and it gives the town something to show visitors besides the flower fields and the mission. It is also a reminder of how things get built here: a committee, a county partner, a few funders, and seven years of people showing up with tools.</p>

<div class="not-prose my-8 rounded-2xl border border-primary/20 bg-accent p-6">
<p class="text-lg font-bold text-accent-foreground">Don't miss the next one</p>
<p class="mt-1 text-sm text-accent-foreground/85">Lompoc Locals sends one email every Monday with the week's events, the new places to eat and the specials around town. Free, no spam, unsubscribe anytime.</p>
<p class="mt-3"><a href="/subscribe" class="inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground no-underline">Get the Monday email →</a></p>
</div>
<p>Heading up after the ribbon cutting? The <a href="/events">events calendar</a> has everything else happening in Lompoc this weekend, and the <a href="/directory">directory</a> has the coffee for before and the tacos for after. All of Lompoc, in one place.</p>
${SRC}`

const contentEs = `<p>Lompoc tiene un patio trasero que casi nadie ha caminado. Empieza donde se acaba el pavimento de South Z Street y sube a los cerros detrás del pueblo, y este sábado crece más de cuatro millas.</p>
<p><strong>Sábado 19 de diciembre, 10 AM.</strong> El listón se corta en el estacionamiento de Lompoc Trails, en la base del Bodger Trail, al final de South Z Street. Es gratis y todos son bienvenidos: caminantes, ciclistas de montaña, niños y vecinos que solo quieren ver de qué se trata.</p>

<h2>Qué se inaugura</h2>
<p>El Bodger Trail ya subía desde South Z Street hasta Lookout Point. La ampliación agrega más de cuatro millas de senderos nuevos para caminar y andar en bici a su alrededor, con siete nombres en el mapa: <strong>Bodger Trail, Valley Vista, Sunset Ridge, Cornisa Blanca, Coffeeberry, Hidden Trail</strong> y <strong>Summit Spur</strong>. Juntos convierten una subida de ida y vuelta en una red que se puede recorrer en circuito y a la que se vuelve.</p>
<p>El sendero lo administra Santa Barbara County Parks. El proyecto lo encabezaron la Lompoc Valley Parks, Recreation and Pool Foundation y su comité Lompoc Trails Hike and Bike, con el respaldo de la oficina de la supervisora del Tercer Distrito, Joan Hartmann, y fondos de la Santa Barbara Foundation, el Club Rotario de Lompoc, la oficina de la supervisora y donantes de la comunidad.</p>

<h2>Siete años de trabajo voluntario</h2>
<p>Nada de esto salió de la camioneta de un contratista. Según el comité, la red es resultado de siete años de planeación, permisos y construcción de senderos hecha por voluntarios, fin de semana tras fin de semana. La apertura del sábado también abre el siguiente capítulo: Lompoc Trails busca voluntarios para el mantenimiento y cuidado de las millas nuevas. Si quieres ser parte, el lugar para anotarte es <a href="https://www.lompochikeandbike.com/" rel="nofollow">lompoctrails.com</a>.</p>

<h2>¿Qué tan empinado es?</h2>
<p>Revisamos los datos de elevación del tramo del Bodger Trail que ya está en el mapa. Desde el inicio, esa primera 0.7 milla sube unos <strong>427 pies</strong>, de aproximadamente 190 pies sobre el nivel del mar a casi 600. Es una subida de verdad, de las que se ganan la vista de todo el valle arriba. Lleva agua, usa zapatos con agarre y date un poco más de tiempo del que sugiere la distancia.</p>

<h2>El sábado, paso a paso</h2>
<ul>
<li><strong>Cuándo:</strong> sábado 19 de diciembre de 2026, 10 AM.</li>
<li><strong>Dónde:</strong> estacionamiento de Lompoc Trails, base del Bodger Trail, al final de South Z Street, Lompoc.</li>
<li><strong>Costo:</strong> gratis.</li>
<li><strong>Quién:</strong> todos. Caminantes y ciclistas comparten estos senderos.</li>
<li><strong>Detalles y voluntariado:</strong> <a href="https://www.lompochikeandbike.com/" rel="nofollow">lompoctrails.com</a>.</li>
</ul>
<p>Para esta historia sobrevolamos los cerros en 3D; <a href="${REEL}" rel="nofollow">mira el video de 30 segundos</a> para ver dónde queda el inicio del sendero sobre el pueblo.</p>

<h2>Por qué importa</h2>
<p>Lompoc siempre tuvo los cerros; no siempre tuvo cómo entrar a ellos. Una red de senderos a la que se llega a pie desde una calle del vecindario cambia el sábado por la mañana de muchas familias, y le da al pueblo algo que mostrar a los visitantes además de los campos de flores y la misión. También recuerda cómo se construyen las cosas aquí: un comité, un socio del condado, unos cuantos patrocinadores y siete años de gente que llega con herramientas.</p>

<div class="not-prose my-8 rounded-2xl border border-primary/20 bg-accent p-6">
<p class="text-lg font-bold text-accent-foreground">No te pierdas el siguiente</p>
<p class="mt-1 text-sm text-accent-foreground/85">Lompoc Locals manda un correo cada lunes con los eventos de la semana, los lugares nuevos para comer y las promociones del pueblo. Gratis, sin spam, cancela cuando quieras.</p>
<p class="mt-3"><a href="/es/subscribe" class="inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground no-underline">Quiero el correo del lunes →</a></p>
</div>
<p>¿Subes después del corte de listón? El <a href="/es/events">calendario de eventos</a> tiene todo lo demás que pasa en Lompoc este fin de semana, y el <a href="/es/directory">directorio</a> tiene el café para antes y los tacos para después. Todo Lompoc, en un solo lugar.</p>
${SRC_ES}`

const row = {
  title: "Lompoc's New Backyard: 4+ Miles of Trails Open Above South Z Street on Dec 19",
  excerpt: "Seven years of volunteer work, seven trail names, one ribbon cutting: the expanded Bodger Trail network opens Saturday, Dec 19 at 10 AM. Where to go, how steep it is, and how to help keep it.",
  titleEs: "El nuevo patio de Lompoc: más de 4 millas de senderos abren sobre South Z Street el 19 de diciembre",
  excerptEs: "Siete años de trabajo voluntario, siete nombres de senderos, un corte de listón: la red ampliada del Bodger Trail abre el sábado 19 de diciembre a las 10 AM. A dónde ir, qué tan empinado es y cómo ayudar a cuidarlo.",
  meta: "Lompoc Trails grand opening Dec 19 2026: 4+ miles of new hiking and biking trails on the expanded Bodger Trail network above South Z Street. Time, place, the seven trail names, the climb, and how to volunteer.",
  metaEs: "Inauguración de Lompoc Trails, 19 de diciembre de 2026: más de 4 millas de senderos nuevos en la red ampliada del Bodger Trail sobre South Z Street. Hora, lugar, los siete nombres, la subida y cómo ser voluntario.",
}
const tags = ["lompoc trails", "bodger trail", "hiking", "mountain biking", "outdoors", "december 2026", "events", "volunteers", "topic:things-to-do"]
const sources = [
  { name: "Noozhawk, Dec 14 2026 (Supervisor Hartmann's office)", url: "https://www.noozhawk.com/expanded-bodger-trail-network-gets-its-day-in-the-sun-with-grand-opening-dec-19/", kind: "outlet" },
  { name: "Lompoc Trails (lompoctrails.com) and the event flyer", url: "https://www.lompochikeandbike.com/", kind: "primary" },
  { name: "Supervisor Joan Hartmann on Instagram", url: "https://www.instagram.com/joanhartmann3d/", kind: "primary" },
]

const [existing] = await sql`select id, image_url from blog_posts where slug = ${SLUG}`
const imageUrl = existing?.image_url ?? (await put("blog/lompoc-trails-grand-opening-2026-cover.jpg", readFileSync(COVER), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url
const publish = process.env.PUBLISH === "1"
if (existing) {
  await sql`update blog_posts set title=${row.title}, excerpt=${row.excerpt}, content=${content}, title_es=${row.titleEs}, excerpt_es=${row.excerptEs},
    content_es=${contentEs}, meta_description=${row.meta}, meta_description_es=${row.metaEs}, tags=${JSON.stringify(tags)}::jsonb, sources=${JSON.stringify(sources)}::jsonb, image_url=${imageUrl},
    status=${publish ? "published" : "draft"}, published_at=${publish ? new Date() : null}, updated_at=now() where id=${existing.id}`
  console.log("updated", existing.id, publish ? "PUBLISHED" : "draft", imageUrl)
} else {
  const [r] = await sql`insert into blog_posts (slug, title, excerpt, content, image_url, category, tags, sources, status, published_at, author_name, meta_description, title_es, excerpt_es, content_es, meta_description_es)
    values (${SLUG}, ${row.title}, ${row.excerpt}, ${content}, ${imageUrl}, 'things-to-do', ${JSON.stringify(tags)}::jsonb, ${JSON.stringify(sources)}::jsonb, ${publish ? "published" : "draft"},
      ${publish ? new Date() : null}, 'Lompoc Locals Team', ${row.meta}, ${row.titleEs}, ${row.excerptEs}, ${contentEs}, ${row.metaEs}) returning id`
  console.log("inserted", r.id, publish ? "PUBLISHED" : "draft", imageUrl)
}

// On-page SEO pass for the two Dec 15 stories (DB only, idempotent):
//  - FAQ sections (visible) + FAQPage JSON-LD inside the article HTML; Event JSON-LD on the trails story
//  - "Related" links from 8 older posts into the new ones (both languages when the Spanish body exists)
// Run: node --env-file=.env.local scripts/seo/trails-and-five-people-seo.mjs
import { neon } from "@neondatabase/serverless"
const sql = neon(process.env.DATABASE_URL)
const SITE = "https://www.lompoclocals.com"
const TRAILS = "lompoc-trails-grand-opening-bodger-trail-2026", FIVE = "five-people-who-made-lompoc"
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`
const faqHtml = (title, qa) => `<h2>${title}</h2>` + qa.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join("")
const faqLd = (qa) => ({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: qa.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a.replace(/<[^>]+>/g, "") } })) })
const insertBefore = (html, marker, block) => html.includes(marker) ? html.replace(marker, block + marker) : html + block

// ---------- trails story ----------
{
  const [p] = await sql`select id, content, content_es, image_url from blog_posts where slug = ${TRAILS}`
  const qa = [
    ["Where is the Lompoc Trails trailhead?", "At the top of South Z Street in Lompoc, in the Lompoc Trails parking lot at the base of the Bodger Trail."],
    ["When is the grand opening of the new Lompoc trails?", "Saturday, December 19, 2026 at 10 AM. The ribbon cutting is free and open to everyone."],
    ["How many miles of new trails are opening?", "More than four miles of new hiking and mountain biking trails, added to the existing Bodger Trail to Lookout Point, with seven named trails in the network."],
    ["Can you mountain bike the Bodger Trail?", "Yes. The network is built for hiking and biking, so expect to share the trail and yield on the climbs."],
    ["Who built and who maintains the Lompoc trails?", "Volunteers of Lompoc Trails (the Lompoc Valley Parks, Recreation and Pool Foundation's Hike and Bike Committee) built the expansion over seven years with Santa Barbara County Parks, which manages the Bodger Trail; they are recruiting volunteers for its upkeep at lompoctrails.com."],
    ["Is there other hiking in Lompoc?", `Yes: La Purísima Mission State Historic Park has about 25 miles of trails, and our <a href="/blog/la-purisima-mission-hiking-history">mission hiking guide</a> covers them. The new South Z Street network is the closest trailhead to town.`],
  ]
  const qaEs = [
    ["¿Dónde está el inicio del sendero de Lompoc Trails?", "Al final de South Z Street en Lompoc, en el estacionamiento de Lompoc Trails, en la base del Bodger Trail."],
    ["¿Cuándo es la inauguración de los senderos nuevos de Lompoc?", "El sábado 19 de diciembre de 2026 a las 10 AM. El corte de listón es gratis y abierto a todos."],
    ["¿Cuántas millas de senderos nuevos se abren?", "Más de cuatro millas de senderos nuevos para caminar y andar en bicicleta de montaña, sumadas al Bodger Trail existente hasta Lookout Point, con siete senderos con nombre en la red."],
    ["¿Se puede andar en bicicleta de montaña en el Bodger Trail?", "Sí. La red está hecha para caminar y andar en bici, así que hay que compartir el sendero y ceder el paso en las subidas."],
    ["¿Quién construyó y quién mantiene los senderos de Lompoc?", "Voluntarios de Lompoc Trails (el comité Hike and Bike de la Lompoc Valley Parks, Recreation and Pool Foundation) construyeron la ampliación durante siete años con Santa Barbara County Parks, que administra el Bodger Trail; buscan voluntarios para el mantenimiento en lompoctrails.com."],
    ["¿Hay otras caminatas en Lompoc?", `Sí: el Parque Histórico Estatal Misión La Purísima tiene unas 25 millas de senderos, y nuestra <a href="/es/blog/la-purisima-mission-hiking-history">guía de caminatas en la misión</a> los cubre. La red nueva de South Z Street es el inicio de sendero más cercano al pueblo.`],
  ]
  const event = { "@context": "https://schema.org", "@type": "Event", name: "Lompoc Trails Grand Opening: expanded Bodger Trail network ribbon cutting", startDate: "2026-12-19T10:00:00-08:00", endDate: "2026-12-19T12:00:00-08:00",
    eventStatus: "https://schema.org/EventScheduled", eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: { "@type": "Place", name: "Lompoc Trails parking lot, base of the Bodger Trail", address: { "@type": "PostalAddress", streetAddress: "Top of South Z Street", addressLocality: "Lompoc", addressRegion: "CA", postalCode: "93436", addressCountry: "US" }, geo: { "@type": "GeoCoordinates", latitude: 34.6306, longitude: -120.4796 } },
    image: [p.image_url], description: "Ribbon cutting for more than four miles of new hiking and biking trails on the expanded Bodger Trail network above Lompoc. Free, everyone welcome.",
    isAccessibleForFree: true, offers: { "@type": "Offer", price: "0", priceCurrency: "USD", availability: "https://schema.org/InStock", url: `${SITE}/events` },
    organizer: { "@type": "Organization", name: "Lompoc Trails (Lompoc Valley Parks, Recreation and Pool Foundation)", url: "https://www.lompochikeandbike.com/" }, url: `${SITE}/blog/${TRAILS}` }
  if (!p.content.includes("Quick answers")) {
    const block = faqHtml("Quick answers", qa) + ld(faqLd(qa)) + ld(event)
    const blockEs = faqHtml("Respuestas rápidas", qaEs) + ld(faqLd(qaEs)) + ld({ ...event, name: "Inauguración de Lompoc Trails: corte de listón de la red ampliada del Bodger Trail", url: `${SITE}/es/blog/${TRAILS}` })
    await sql`update blog_posts set content = ${insertBefore(p.content, '<div class="not-prose', block)}, content_es = ${insertBefore(p.content_es, '<div class="not-prose', blockEs)}, updated_at = now() where id = ${p.id}`
    console.log("trails: FAQ + Event schema added")
  } else console.log("trails: already done")
}
// ---------- five people ----------
{
  const [p] = await sql`select id, content, content_es from blog_posts where slug = ${FIVE}`
  const qa = [
    ["Who founded Lompoc?", "The town was laid out in 1874 by a temperance colony led by William Wallace Broughton; the Lompoc Land Company was formed in August 1874 and the first Lompoc Record came out in April 1875."],
    ["Why is Lompoc called the Valley of Flowers?", "Because of the flower seed industry that began when W. Atlee Burpee set up Floradale Farm in 1909 to grow sweet peas; other seed companies followed and the fields became the town's signature."],
    ["Who was Pacomio?", "A Chumash carpenter raised at Mission La Purísima who led about 400 people there during the Chumash revolt of 1824; he later served as a police commissioner in Monterey."],
    ["Who is Ryon Park named after?", "Mary Ryon, who farmed in Lompoc from 1874 and left the town 7.5 acres in her will; the city received the land in 1910 and the park is 22.5 acres today."],
    ["Why was Mission La Purísima moved?", "The December 1812 earthquake destroyed the original mission; Father Mariano Payeras re-established it in April 1813 at its present site, now La Purísima Mission State Historic Park."],
  ]
  const qaEs = [
    ["¿Quién fundó Lompoc?", "El pueblo lo trazó en 1874 una colonia de templanza encabezada por William Wallace Broughton; la Lompoc Land Company se formó en agosto de 1874 y el primer Lompoc Record salió en abril de 1875."],
    ["¿Por qué a Lompoc le dicen el Valle de las Flores?", "Por la industria de semillas de flor que empezó cuando W. Atlee Burpee montó Floradale Farm en 1909 para cultivar chícharos de olor; siguieron otras compañías y los campos se volvieron el sello del pueblo."],
    ["¿Quién fue Pacomio?", "Un carpintero chumash criado en la Misión La Purísima que encabezó a unas 400 personas ahí durante la rebelión chumash de 1824; después fue comisario de policía en Monterey."],
    ["¿Por quién se llama así el Ryon Park?", "Por Mary Ryon, que cultivó en Lompoc desde 1874 y le dejó al pueblo 7.5 acres en su testamento; la ciudad recibió el terreno en 1910 y hoy el parque tiene 22.5 acres."],
    ["¿Por qué movieron la Misión La Purísima?", "El terremoto de diciembre de 1812 destruyó la misión original; el padre Mariano Payeras la volvió a fundar en abril de 1813 en su sitio actual, hoy Parque Histórico Estatal Misión La Purísima."],
  ]
  if (!p.content.includes("Quick answers")) {
    await sql`update blog_posts set content = ${insertBefore(p.content, '<div class="not-prose', faqHtml("Quick answers", qa) + ld(faqLd(qa)))}, content_es = ${insertBefore(p.content_es, '<div class="not-prose', faqHtml("Respuestas rápidas", qaEs) + ld(faqLd(qaEs)))}, updated_at = now() where id = ${p.id}`
    console.log("five: FAQ schema added")
  } else console.log("five: already done")
}
// ---------- related links from older posts ----------
const LINKS = {
  [FIVE]: { en: `<p><strong>Related:</strong> <a href="/blog/${FIVE}">Five people who made Lompoc</a>: Payeras, Pacomio, Broughton, Burpee and Mary Ryon, with the dates and sources.</p>`, es: `<p><strong>Relacionado:</strong> <a href="/es/blog/${FIVE}">Cinco personas que hicieron Lompoc</a>: Payeras, Pacomio, Broughton, Burpee y Mary Ryon, con fechas y fuentes.</p>` },
  [TRAILS]: { en: `<p><strong>New for hikers and riders:</strong> <a href="/blog/${TRAILS}">4+ miles of new trails above South Z Street open December 19</a>, the expanded Bodger Trail network, with the climb numbers and how to get there.</p>`, es: `<p><strong>Nuevo para caminantes y ciclistas:</strong> <a href="/es/blog/${TRAILS}">Más de 4 millas de senderos nuevos sobre South Z Street abren el 19 de diciembre</a>, la red ampliada del Bodger Trail, con las cifras de la subida y cómo llegar.</p>` },
}
const PLAN = { "history-of-lompoc-california": [FIVE], "la-purisima-mission-lompoc": [FIVE], "lompoc-flower-fields-seed-capital": [FIVE], "la-purisima-mission-hiking-history": [FIVE, TRAILS],
  "hidden-gems-lompoc": [TRAILS], "top-10-things-to-do-in-lompoc": [TRAILS], "free-things-to-do-lompoc": [TRAILS], "bodger-trail-network-expands-with-grand-opening-dec-19": [TRAILS] }
for (const [slug, targets] of Object.entries(PLAN)) {
  const [p] = await sql`select id, content, content_es from blog_posts where slug = ${slug}`
  if (!p) { console.log("missing", slug); continue }
  let c = p.content, ces = p.content_es, n = 0
  for (const t of targets) {
    if (!c.includes(`/blog/${t}`)) { c = insertBefore(c, '<div class="sources">', LINKS[t].en); n++ }
    if (ces && !ces.includes(`/blog/${t}`)) ces = insertBefore(ces, '<div class="sources">', LINKS[t].es)
  }
  if (n) { await sql`update blog_posts set content = ${c}, content_es = ${ces}, updated_at = now() where id = ${p.id}`; console.log("linked", slug, "->", targets.join(",")) } else console.log("already", slug)
}

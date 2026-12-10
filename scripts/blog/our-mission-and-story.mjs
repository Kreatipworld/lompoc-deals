// Rewrite of the Aug 6 draft "Why Lompoc Locals Exists" (post 97) to the current rules: no "free" pitch to
// businesses, the Monday edition (not Saturday), today's numbers, no owner name, one positioning line.
// Stays a DRAFT until Andres says publish: PUBLISH=1 node --env-file=.env.local scripts/blog/our-mission-and-story.mjs
import { neon } from "@neondatabase/serverless"
import { put } from "@vercel/blob"
import { readFileSync } from "node:fs"
const sql = neon(process.env.DATABASE_URL)
const SLUG = "our-mission-and-story"
// Cover: our own Ryon Park festival aerial (the /locals hero) with the positioning line, rendered Dec 9 2026.
const COVER = "content/blog/covers/our-mission-and-story.jpg"

const content = `<p>If you have lived in Lompoc for any amount of time, you know the feeling. The market came and went last weekend and you heard about it on Monday. A rocket lit up the sky over the valley and you caught the tail end from the driveway, wishing you had known to look up ten minutes earlier. A shop on H Street ran its best deal of the year and the only people who knew were the ones who happened to walk past the window.</p>

<p>Lompoc's problem was never that nothing happens here. It is that everything happens quietly.</p>

<h2>Where this started</h2>
<p>Lompoc Locals did not begin as a website. It began years ago as <strong>Lompoc Eats</strong>, a community built around the thing this town has always done well: food. Taquerias and family kitchens, barbecue and bakeries, the places locals argue about and defend like family. What that community proved, year after year, was simple: when neighbors hear about something good in town, they show up for it.</p>

<p>It also kept proving the harder lesson. For every full table there was a great business nobody had heard of. For every packed event there was one that deserved a crowd and got a quiet room, not because people did not care, but because there was no single place where the whole town could see what was going on. "Community" and "communication" share a root for a reason. We had the community. We were missing the communication.</p>

<h2>All of Lompoc, in one place</h2>
<p>So that became the job, and the line we hold ourselves to: <strong>all of Lompoc, in one place.</strong> Doing it meant walking the town business by business. Real photos instead of stock images. Hours synced from what each business posts, addresses, map pins and descriptions in plain words, in English and in Spanish, because that is who Lompoc is. An events calendar that treats a Vandenberg launch, an art walk and a Saturday market as equally worth knowing about. A news desk that writes up what the city, the schools and the base announce, the same day, with the source named. And a Monday edition that lands in your inbox with the week's events, news and members' deals, so nobody finds out <em>after</em> anymore.</p>

<h2>What exists today (December 2026)</h2>
<ul>
<li><strong>455 Lompoc and Vandenberg businesses</strong> with their own pages, 432 of them with real photos, and hours synced every month.</li>
<li><strong>364 events</strong> listed this year, including all 34 rocket launches from the base, with the next 40 already on the calendar.</li>
<li><strong>144 local news stories</strong> since August, written from primary sources and credited.</li>
<li><strong>50 guides</strong> to the town: breakfast, the flower fields, Jalama, the murals, the Wine Ghetto, moving here.</li>
<li><strong>Every page in English and Spanish.</strong></li>
<li><strong>The Monday edition</strong>, one email with the whole week in it.</li>
<li><strong>Videos every week</strong> on Instagram, Facebook and TikTok, about 15,000 views a week in a town of 44,000 people.</li>
</ul>
<p>All of it open to everyone who lives here. That is not a promotion; it is the point.</p>

<h2>The promise</h2>
<p>We want to be <strong>the reliable source of information in Lompoc</strong>. That means facts only, with the source named. Hours that come from the business, not from a guess. Listings that get fixed or closed when they are wrong, never left up. When we do not know, we say so.</p>

<h2>The mission</h2>
<p>One sentence: <strong>help locals, businesses and visitors actually find each other.</strong></p>
<p>When that works, everybody wins at once. The shop that does great work gets seen for it. The family deciding what to do on a Saturday has ten answers instead of zero. The visitor who came for the flower fields finds the taqueria, the winery and a reason to come back. The town gets busier, together and on its own terms.</p>

<h2>How it stays honest</h2>
<p>Lompoc Locals is made by locals, for locals. It is paid for by the Lompoc businesses that choose to grow with us as members, not by selling your attention to whoever bids for it. Members get their deals in the Monday edition, a spot on the homepage and a video of their own; everyone else gets a page that is accurate. When you reply to any of our emails, a real person here in Lompoc reads it.</p>

<h2>Be part of it</h2>
<p>If you live here: <a href="/subscribe">get the Monday edition</a>. It is the easiest way to stop missing your own town. If you run a business here: your page is probably already live, and <a href="/partners">this is how to make it yours</a>. Either way, tell one neighbor. That is how this whole thing has always worked.</p>

<p><em>The Lompoc Locals team</em></p>`

const contentEs = `<p>Si has vivido en Lompoc por cualquier cantidad de tiempo, conoces la sensación. El mercado llegó y se fue el fin de semana pasado y te enteraste el lunes. Un cohete iluminó el cielo del valle y alcanzaste a ver el final desde la cochera, deseando haber sabido mirar hacia arriba diez minutos antes. Una tienda de la calle H sacó su mejor oferta del año y los únicos que lo supieron fueron los que pasaron frente a la vitrina.</p>

<p>El problema de Lompoc nunca fue que aquí no pasa nada. Es que todo pasa en silencio.</p>

<h2>Dónde empezó esto</h2>
<p>Lompoc Locals no empezó como un sitio web. Empezó hace años como <strong>Lompoc Eats</strong>, una comunidad construida alrededor de lo que este pueblo siempre ha hecho bien: la comida. Taquerías y cocinas familiares, barbacoa y panaderías, los lugares que los locales discuten y defienden como si fueran familia. Lo que esa comunidad demostró, año tras año, fue simple: cuando los vecinos se enteran de algo bueno en el pueblo, van.</p>

<p>También demostró la lección más dura. Por cada mesa llena había un gran negocio del que nadie había oído hablar. Por cada evento lleno había uno que merecía público y le tocó un salón vacío, no porque a la gente no le importara, sino porque no había un solo lugar donde todo el pueblo pudiera ver qué estaba pasando. "Comunidad" y "comunicación" comparten raíz por algo. Teníamos la comunidad. Nos faltaba la comunicación.</p>

<h2>Todo Lompoc, en un solo lugar</h2>
<p>Así que ese se volvió el trabajo, y la línea con la que nos medimos: <strong>todo Lompoc, en un solo lugar.</strong> Hacerlo significó recorrer el pueblo negocio por negocio. Fotos reales en vez de imágenes de archivo. Horarios sincronizados con lo que publica cada negocio, direcciones, pines en el mapa y descripciones en palabras sencillas, en inglés y en español, porque eso es Lompoc. Un calendario de eventos que trata un lanzamiento de Vandenberg, una caminata de arte y un mercado de sábado como igual de importantes. Una mesa de noticias que escribe lo que anuncian la ciudad, las escuelas y la base, el mismo día, con la fuente nombrada. Y una edición de lunes que llega a tu correo con los eventos, las noticias y las ofertas de los miembros de la semana, para que nadie se entere <em>después</em>.</p>

<h2>Lo que existe hoy (diciembre de 2026)</h2>
<ul>
<li><strong>455 negocios de Lompoc y Vandenberg</strong> con su propia página, 432 de ellos con fotos reales, y horarios sincronizados cada mes.</li>
<li><strong>364 eventos</strong> publicados este año, incluidos los 34 lanzamientos de cohetes desde la base, con los próximos 40 ya en el calendario.</li>
<li><strong>144 noticias locales</strong> desde agosto, escritas a partir de fuentes primarias y con crédito.</li>
<li><strong>50 guías</strong> del pueblo: el desayuno, los campos de flores, Jalama, los murales, el Wine Ghetto, mudarse aquí.</li>
<li><strong>Cada página en inglés y español.</strong></li>
<li><strong>La edición de lunes</strong>, un correo con toda la semana adentro.</li>
<li><strong>Videos cada semana</strong> en Instagram, Facebook y TikTok, unas 15,000 vistas por semana en un pueblo de 44,000 personas.</li>
</ul>
<p>Todo abierto para todos los que viven aquí. Eso no es una promoción; es el punto.</p>

<h2>La promesa</h2>
<p>Queremos ser <strong>la fuente confiable de información en Lompoc</strong>. Eso significa solo hechos, con la fuente nombrada. Horarios que vienen del negocio, no de una suposición. Páginas que se corrigen o se cierran cuando están mal, nunca se dejan así. Cuando no sabemos, lo decimos.</p>

<h2>La misión</h2>
<p>Una oración: <strong>ayudar a que los locales, los negocios y los visitantes de verdad se encuentren.</strong></p>
<p>Cuando eso funciona, todos ganan al mismo tiempo. El negocio que hace buen trabajo es visto por ello. La familia que decide qué hacer el sábado tiene diez respuestas en vez de cero. El visitante que vino por los campos de flores encuentra la taquería, la vinícola y una razón para volver. El pueblo se mueve más, junto y a su manera.</p>

<h2>Cómo se mantiene honesto</h2>
<p>Lompoc Locals está hecho por locales, para locales. Lo pagan los negocios de Lompoc que eligen crecer con nosotros como miembros, no la venta de tu atención al mejor postor. Los miembros tienen sus ofertas en la edición de lunes, un lugar en la portada y un video propio; todos los demás tienen una página que es correcta. Cuando respondes a cualquiera de nuestros correos, lo lee una persona real aquí en Lompoc.</p>

<h2>Sé parte</h2>
<p>Si vives aquí: <a href="/es/subscribe">recibe la edición de lunes</a>. Es la forma más fácil de dejar de perderte tu propio pueblo. Si tienes un negocio aquí: tu página probablemente ya está publicada, y <a href="/es/partners">así es como la haces tuya</a>. De cualquier forma, cuéntale a un vecino. Así es como esto siempre ha funcionado.</p>

<p><em>El equipo de Lompoc Locals</em></p>`

const row = {
  title: "Why Lompoc Locals Exists: All of Lompoc, in One Place",
  excerpt: "Lompoc's problem was never that nothing happens here. It is that everything happens quietly. How a food community became the town's hub, what exists today, and the promise we hold ourselves to.",
  titleEs: "Por qué existe Lompoc Locals: todo Lompoc, en un solo lugar",
  excerptEs: "El problema de Lompoc nunca fue que aquí no pasa nada. Es que todo pasa en silencio. Cómo una comunidad de comida se volvió el hub del pueblo, lo que existe hoy y la promesa con la que nos medimos.",
  meta: "The story behind Lompoc Locals: from the Lompoc Eats community to a bilingual town hub with 455 business pages, a daily news desk, every rocket launch and the Monday edition. Our mission and our promise.",
  metaEs: "La historia detrás de Lompoc Locals: de la comunidad Lompoc Eats a un hub bilingüe del pueblo con 455 páginas de negocios, noticias diarias, cada lanzamiento de cohete y la edición de lunes. Nuestra misión y nuestra promesa.",
}
const tags = ["mission", "lompoc", "community", "about us"]
const publish = process.env.PUBLISH === "1"
const [existing] = await sql`select id, image_url from blog_posts where slug = ${SLUG}`
if (!existing) throw new Error("post 97 not found")
const imageUrl = existing.image_url ?? (await put(`blog/${SLUG}-cover.jpg`, readFileSync(COVER), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url
await sql`update blog_posts set title=${row.title}, excerpt=${row.excerpt}, content=${content}, title_es=${row.titleEs}, excerpt_es=${row.excerptEs},
  content_es=${contentEs}, image_url=${imageUrl}, meta_description=${row.meta}, meta_description_es=${row.metaEs}, tags=${JSON.stringify(tags)}::jsonb, author_name='Lompoc Locals Team',
  status=${publish ? "published" : "draft"}, published_at=${publish ? new Date() : null}, updated_at=now() where id=${existing.id}`
console.log("updated", existing.id, imageUrl, publish ? "PUBLISHED" : "draft (waiting for Andres)")

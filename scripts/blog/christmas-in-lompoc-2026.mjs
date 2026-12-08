// Guide: Christmas in Lompoc 2026. Every date and time comes from our own events table (sources:
// Explore Lompoc, Evvnt, State Parks, the organizers' own submissions) and our own news posts.
// Member lines reuse the claims verified for the Dec 7 "seven windows" video. No owner names.
// Run (draft):   node --env-file=.env.local scripts/blog/christmas-in-lompoc-2026.mjs
// Run (publish): PUBLISH=1 node --env-file=.env.local scripts/blog/christmas-in-lompoc-2026.mjs
import { readFileSync } from "node:fs"
import { put } from "@vercel/blob"
import { neon } from "@neondatabase/serverless"
const sql = neon(process.env.DATABASE_URL)
const SLUG = "christmas-in-lompoc-2026"
const COVER = "content/blog/covers/christmas-in-lompoc-2026.jpg"

const content = `<p>The Children's Christmas Parade already rolled down Ocean Avenue in the rain on December 4, and the town did not go home afterward. December in Lompoc has Santa on four Saturdays and Sundays, two choir concerts in one day, a candlelit mission, a 5K you run against Santa, a lights contest, a dance recital at the Civic Auditorium and shop windows full of things made here. This is the whole month in one place, with every stop linked to its page on <a href="/events">lompoclocals.com/events</a>.</p>

<h2>Saturday, December 12 is the big day</h2>
<p>If you only have one Saturday, this is it. Here is how the day lines up:</p>
<ul>
<li><strong>8 AM, Chase Santa 5K and Kids Run, River Park.</strong> Registration opens at 8, the chase starts at 9. Keep pace with Santa and the first five finishers who beat him in each age group win a prize. $5 per person plus one unwrapped toy per family for Toys for Tots. Kids 12 and under run a half mile. Details in our story on the <a href="/blog/chase-santa-5k-returns-to-river-park-december-12">Chase Santa 5K</a>.</li>
<li><strong>9 to 11 AM, Breakfast with Santa, Dick DeWees Community Center, 1120 W Ocean Ave.</strong> Pancakes, holiday music, photos with Santa, letter writing and crafts. You need to register ahead; spots fill up.</li>
<li><strong>10 AM to 1 PM, Victorian Holiday Open House, Fabing McKay Spanne House, 207 N L St.</strong> One of the first homes built in Lompoc (1875), decorated the way families did it back then. Donations welcome.</li>
<li><strong>Santa at The Garden Shoppe, 122 W Ocean Ave.</strong> Santa and his sleigh meet kids and pets for photos on December 12, 13, 19 and 20. Bring your phone or camera. Hours are on <a href="/biz/the-garden-shoppe">their page</a>.</li>
<li><strong>Toys for Tots distribution, Veterans Memorial Building.</strong> Toys collected in Lompoc stay in Lompoc. New, unwrapped toys can still be dropped at fire stations. Our story: <a href="/blog/lompoc-toys-for-tots-campaign-kicks-off-distribution-set-for-dec-12">Toys for Tots 2026</a>.</li>
<li><strong>1 PM, Winter on Wheels community bike ride, Hapgood Elementary, 324 S A St.</strong> Families gather at 1, the ride rolls out at 1:30.</li>
<li><strong>3 PM, Lompoc Valley Master Chorale Winter Concert, First United Methodist Church, 925 N F St.</strong> Holiday favorites from a choir that has sung in the valley for 35 years. $20 general, $5 for students under 18, free under 13.</li>
<li><strong>7 PM, Winter Concert at La Purísima Mission.</strong> The same chorale sings again on the mission grounds, lit by candles, with refreshments afterward. Proceeds support the mission's animals.</li>
</ul>

<h2>The rest of the month</h2>
<ul>
<li><strong>Tuesdays, 6 PM (Dec 8, 15, 22), A Christmas Carol: An Advent Journey, One Room Escapes &amp; Coffee, 113 N A St.</strong> A weekly reading and conversation around Dickens' story.</li>
<li><strong>Wednesday Dec 9, 6 to 8 PM, SEAson's Greetings, Cabrillo High School Aquarium, 4350 Constellation Rd.</strong> Student exhibits with holiday decorations. Free, all ages.</li>
<li><strong>Sunday Dec 13, 5:30 PM, A Merry Christmas Tea Celebration, One Room Escapes &amp; Coffee.</strong> Festive teas, food and live music.</li>
<li><strong>Through Wednesday Dec 16, 3 PM: nominate a house or a storefront for the Holiday Lights &amp; Decoration Contest.</strong> Homes and businesses are judged separately; call (805) 875-8034 or email beautification@ci.lompoc.ca.us. Our story: <a href="/blog/lompoc-holiday-lights-contest-now-accepting-nominations-through-dec-16">lights contest 2026</a>.</li>
<li><strong>Saturday Dec 19, 7 PM and Sunday Dec 20, 2 PM, Velvet Movement Winter Recital, Lompoc Civic Auditorium.</strong> Dancers from age 1 to adult on one stage. Tickets through <a href="/biz/velvet-movement-academy">Velvet Movement Dance &amp; Cheer Academy</a>.</li>
<li><strong>Saturday nights, live music at Hangar 7 Social House, 107 W Ocean Ave</strong> (Dec 12, 19 and 26). <a href="/biz/hangar-7-social-house">Their page</a> has the hours.</li>
<li><strong>Saturday Dec 26, 10 AM, Lompoc Valley Historical Society open house</strong> at the Fabing McKay Spanne House, and <strong>2 PM, Artesia School Museum open house, 115 W Chestnut Ave</strong>, the 1876 one-room schoolhouse kept as it was when it closed in 1961.</li>
<li><strong>Thursday Dec 31, 10 AM, Last Day Hike at La Purísima Mission.</strong> A staff-led 1.5-mile walk through the mission grounds and the Burton Mesa, free, kids with an adult.</li>
</ul>
<p>Two Falcon 9 launches from Vandenberg are also on this week's calendar. Launch times move; the <a href="/events">events page</a> keeps the current window.</p>

<h2>Where to buy Christmas in Lompoc</h2>
<p>Seven windows on H Street and Ocean Avenue cover most of a Christmas list, and every one of them is a Lompoc business:</p>
<ul>
<li><a href="/biz/lompoc-valley-florist">Lompoc Valley Florist</a>, 322 N H St, Suite A: holiday arrangements.</li>
<li><a href="/biz/sweet-baking-co">Sweet Baking Co.</a>, 322 N H St, Suite C: holiday cupcakes and sugar cookies.</li>
<li><a href="/biz/vargas-jewelers-trophies-awards">Vargas Jewelers</a>, 640 N H St: fine jewelry and watches, in Lompoc since 1974.</li>
<li><a href="/biz/the-garden-shoppe">The Garden Shoppe</a>, 122 W Ocean Ave: gifts handmade by local makers, open seven days a week until after Christmas.</li>
<li><a href="/biz/panader-a-don-tacho">Panadería Don Tacho</a>, 1133 N H St, Suite B: pan dulce for the Christmas table, open from 4 AM.</li>
<li><a href="/biz/the-waxed-honey">The Waxed Honey</a>, 415 E Ocean Ave, Suite H: party-ready before the holiday photos, booked online.</li>
<li><a href="/biz/santa-robin-lompoc">Santa Robin</a>: Santa comes to you, for home visits and parties in Lompoc, Santa Maria, Buellton and Solvang.</li>
</ul>
<p>Feeding the family between stops? <a href="/biz/eddies-grill">Eddie's Grill</a>, <a href="/biz/taqueria-don-tacho">Taqueria Don Tacho</a> and <a href="/biz/toro-loco">Toro Loco</a> are all on H Street and Central Avenue, with today's hours on their pages. Every other shop, restaurant and service in town is in the <a href="/directory">directory</a>, with hours synced from Google and a map.</p>

<h2>Keep this page handy</h2>
<p>We update the <a href="/events">events calendar</a> every day through New Year's, and the <a href="/this-week">This Week</a> page shows what is on right now. All of Lompoc, in one place.</p>`

const contentEs = `<p>El Desfile Navideño de los Niños ya recorrió Ocean Avenue bajo la lluvia el 4 de diciembre, y el pueblo no se fue a casa después. Diciembre en Lompoc tiene a Santa cuatro fines de semana, dos conciertos de coro en un solo día, una misión iluminada con velas, una carrera de 5K contra Santa, un concurso de luces, un recital de baile en el Civic Auditorium y vitrinas llenas de cosas hechas aquí. Aquí está todo el mes en un solo lugar, con cada parada enlazada a su página en <a href="/es/events">lompoclocals.com/events</a>.</p>

<h2>El sábado 12 de diciembre es el gran día</h2>
<p>Si solo tienes un sábado, es este. Así se acomoda el día:</p>
<ul>
<li><strong>8 AM, Chase Santa 5K y carrera infantil, River Park.</strong> El registro abre a las 8 y la persecución empieza a las 9. Sigue el paso de Santa: los primeros cinco que le ganen en cada grupo de edad reciben premio. $5 por persona más un juguete nuevo sin envolver por familia para Toys for Tots. Los niños de 12 años o menos corren media milla. Detalles en nuestra nota del <a href="/es/blog/chase-santa-5k-returns-to-river-park-december-12">Chase Santa 5K</a>.</li>
<li><strong>9 a 11 AM, Desayuno con Santa, Dick DeWees Community Center, 1120 W Ocean Ave.</strong> Pancakes, música navideña, fotos con Santa, cartas y manualidades. Hay que registrarse antes; los lugares se acaban.</li>
<li><strong>10 AM a 1 PM, casa victoriana abierta por las fiestas, Fabing McKay Spanne House, 207 N L St.</strong> Una de las primeras casas construidas en Lompoc (1875), decorada como lo hacían las familias de entonces. Se aceptan donativos.</li>
<li><strong>Santa en The Garden Shoppe, 122 W Ocean Ave.</strong> Santa y su trineo reciben a niños y mascotas para fotos el 12, 13, 19 y 20 de diciembre. Lleva tu teléfono o cámara. El horario está en <a href="/es/biz/the-garden-shoppe">su página</a>.</li>
<li><strong>Entrega de Toys for Tots, Veterans Memorial Building.</strong> Los juguetes que se juntan en Lompoc se quedan en Lompoc. Todavía puedes dejar juguetes nuevos sin envolver en las estaciones de bomberos. Nuestra nota: <a href="/es/blog/lompoc-toys-for-tots-campaign-kicks-off-distribution-set-for-dec-12">Toys for Tots 2026</a>.</li>
<li><strong>1 PM, paseo comunitario en bici Winter on Wheels, Hapgood Elementary, 324 S A St.</strong> Las familias se reúnen a la 1 y el paseo sale a la 1:30.</li>
<li><strong>3 PM, Concierto de Invierno del Lompoc Valley Master Chorale, First United Methodist Church, 925 N F St.</strong> Clásicos navideños de un coro que lleva 35 años cantando en el valle. $20 general, $5 estudiantes menores de 18, gratis menores de 13.</li>
<li><strong>7 PM, Concierto de Invierno en la Misión La Purísima.</strong> El mismo coro canta otra vez en los terrenos de la misión, iluminados con velas, con refrigerio después. Lo recaudado apoya a los animales de la misión.</li>
</ul>

<h2>El resto del mes</h2>
<ul>
<li><strong>Martes, 6 PM (8, 15 y 22 de diciembre), A Christmas Carol: An Advent Journey, One Room Escapes &amp; Coffee, 113 N A St.</strong> Lectura y conversación semanal sobre la historia de Dickens.</li>
<li><strong>Miércoles 9 de diciembre, 6 a 8 PM, SEAson's Greetings, acuario de Cabrillo High School, 4350 Constellation Rd.</strong> Exhibiciones de los estudiantes con decoración navideña. Gratis, para todas las edades.</li>
<li><strong>Domingo 13 de diciembre, 5:30 PM, A Merry Christmas Tea Celebration, One Room Escapes &amp; Coffee.</strong> Tés festivos, comida y música en vivo.</li>
<li><strong>Hasta el miércoles 16 de diciembre a las 3 PM: nomina una casa o un negocio para el concurso de luces y decoración navideña.</strong> Casas y negocios se califican por separado; llama al (805) 875-8034 o escribe a beautification@ci.lompoc.ca.us. Nuestra nota: <a href="/es/blog/lompoc-holiday-lights-contest-now-accepting-nominations-through-dec-16">concurso de luces 2026</a>.</li>
<li><strong>Sábado 19 de diciembre, 7 PM, y domingo 20 de diciembre, 2 PM, Recital de Invierno de Velvet Movement, Lompoc Civic Auditorium.</strong> Bailarines desde 1 año hasta adultos en un mismo escenario. Boletos a través de <a href="/es/biz/velvet-movement-academy">Velvet Movement Dance &amp; Cheer Academy</a>.</li>
<li><strong>Sábados por la noche, música en vivo en Hangar 7 Social House, 107 W Ocean Ave</strong> (12, 19 y 26 de diciembre). <a href="/es/biz/hangar-7-social-house">Su página</a> tiene el horario.</li>
<li><strong>Sábado 26 de diciembre, 10 AM, casa abierta de la Sociedad Histórica del Valle de Lompoc</strong> en la Fabing McKay Spanne House, y <strong>2 PM, casa abierta del Museo Escuela Artesia, 115 W Chestnut Ave</strong>, la escuelita de un salón de 1876 conservada tal como quedó cuando cerró en 1961.</li>
<li><strong>Jueves 31 de diciembre, 10 AM, caminata de fin de año en la Misión La Purísima.</strong> Una caminata guiada de 1.5 millas por los terrenos de la misión y la Burton Mesa, gratis; los niños van acompañados de un adulto.</li>
</ul>
<p>También hay dos lanzamientos de Falcon 9 desde Vandenberg en el calendario de esta semana. Las horas cambian; la <a href="/es/events">página de eventos</a> tiene la ventana vigente.</p>

<h2>Dónde comprar la Navidad en Lompoc</h2>
<p>Siete vitrinas en la calle H y Ocean Avenue cubren casi toda la lista navideña, y todas son negocios de Lompoc:</p>
<ul>
<li><a href="/es/biz/lompoc-valley-florist">Lompoc Valley Florist</a>, 322 N H St, Suite A: arreglos navideños.</li>
<li><a href="/es/biz/sweet-baking-co">Sweet Baking Co.</a>, 322 N H St, Suite C: cupcakes y galletas de azúcar navideñas.</li>
<li><a href="/es/biz/vargas-jewelers-trophies-awards">Vargas Jewelers</a>, 640 N H St: joyería fina y relojes, en Lompoc desde 1974.</li>
<li><a href="/es/biz/the-garden-shoppe">The Garden Shoppe</a>, 122 W Ocean Ave: regalos hechos a mano por artesanos locales, abierto los siete días hasta después de Navidad.</li>
<li><a href="/es/biz/panader-a-don-tacho">Panadería Don Tacho</a>, 1133 N H St, Suite B: pan dulce para la mesa navideña, abre desde las 4 AM.</li>
<li><a href="/es/biz/the-waxed-honey">The Waxed Honey</a>, 415 E Ocean Ave, Suite H: lista para las fotos de las fiestas, con cita en línea.</li>
<li><a href="/es/biz/santa-robin-lompoc">Santa Robin</a>: Santa va a tu casa, para visitas y fiestas en Lompoc, Santa Maria, Buellton y Solvang.</li>
</ul>
<p>¿Hay que dar de comer a la familia entre paradas? <a href="/es/biz/eddies-grill">Eddie's Grill</a>, <a href="/es/biz/taqueria-don-tacho">Taqueria Don Tacho</a> y <a href="/es/biz/toro-loco">Toro Loco</a> están en la calle H y Central Avenue, con el horario de hoy en sus páginas. Todas las demás tiendas, restaurantes y servicios del pueblo están en el <a href="/es/directory">directorio</a>, con horarios sincronizados con Google y un mapa.</p>

<h2>Guarda esta página</h2>
<p>Actualizamos el <a href="/es/events">calendario de eventos</a> todos los días hasta Año Nuevo, y la página <a href="/es/this-week">Esta semana</a> muestra lo que está pasando ahora mismo. Todo Lompoc, en un solo lugar.</p>`

const row = {
  title: "Christmas in Lompoc 2026: Santa, Concerts, Lights and Where to Shop Local",
  excerpt: "Every December date in one place: four Santa days, the Chase Santa 5K, two Master Chorale concerts on Dec 12, the lights contest, the Velvet Movement recital, and seven Lompoc shop windows for your list.",
  titleEs: "Navidad en Lompoc 2026: Santa, conciertos, luces y dónde comprar local",
  excerptEs: "Todas las fechas de diciembre en un solo lugar: cuatro días con Santa, el Chase Santa 5K, dos conciertos del Master Chorale el 12 de diciembre, el concurso de luces, el recital de Velvet Movement y siete vitrinas de Lompoc para tu lista.",
  meta: "Christmas in Lompoc, CA 2026: Santa dates, Breakfast with Santa, Chase Santa 5K, Master Chorale concerts, La Purísima by candlelight, the lights contest and where to shop local on H Street.",
  metaEs: "Navidad en Lompoc, CA 2026: fechas con Santa, Desayuno con Santa, Chase Santa 5K, conciertos del Master Chorale, La Purísima a la luz de las velas, el concurso de luces y dónde comprar local en la calle H.",
}
const tags = ["christmas", "holidays", "santa", "december 2026", "events", "shop local", "topic:things-to-do"]

const [existing] = await sql`select id, image_url from blog_posts where slug = ${SLUG}`
const imageUrl = existing?.image_url ?? (await put("blog/christmas-in-lompoc-2026-cover.jpg", readFileSync(COVER), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url
const publish = process.env.PUBLISH === "1"
if (existing) {
  await sql`update blog_posts set title=${row.title}, excerpt=${row.excerpt}, content=${content}, title_es=${row.titleEs}, excerpt_es=${row.excerptEs},
    content_es=${contentEs}, meta_description=${row.meta}, meta_description_es=${row.metaEs}, tags=${JSON.stringify(tags)}::jsonb, image_url=${imageUrl},
    status=${publish ? "published" : "draft"}, published_at=${publish ? new Date() : null}, updated_at=now() where id=${existing.id}`
  console.log("updated", existing.id, publish ? "PUBLISHED" : "draft")
} else {
  const [r] = await sql`insert into blog_posts (slug, title, excerpt, content, image_url, category, tags, status, published_at, author_name, meta_description, title_es, excerpt_es, content_es, meta_description_es)
    values (${SLUG}, ${row.title}, ${row.excerpt}, ${content}, ${imageUrl}, 'things-to-do', ${JSON.stringify(tags)}::jsonb, ${publish ? "published" : "draft"},
      ${publish ? new Date() : null}, 'Lompoc Locals Team', ${row.meta}, ${row.titleEs}, ${row.excerptEs}, ${contentEs}, ${row.metaEs}) returning id`
  console.log("inserted", r.id, publish ? "PUBLISHED" : "draft", imageUrl)
}

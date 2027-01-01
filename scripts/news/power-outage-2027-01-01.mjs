import { neon } from "@neondatabase/serverless"
const sql = neon(process.env.DATABASE_URL)
const slug = "lompoc-power-outage-new-years-morning-2027"
const en = `<p>Lompoc started 2027 in the dark. Parts of town lost power on New Year's morning after a stormy night, KSBY reported. By 7:30 AM the outage reached the area around Ocean Avenue and 7th Street.</p>
<p>On North H Street, traffic signals near the Motel 6 went dark and some businesses along the street closed or had no power, while others across H Street still had electricity.</p>
<p>Overnight, a large power pole came down onto a home at A and Pine streets. A city spokesperson told KSBY it was unclear whether the downed pole caused the outage. How many homes lost power was not immediately known.</p>
<p>The City of Lompoc, which runs its own electric utility, posted shortly before 9 AM that it was aware of the outages and working to restore power. By late morning the lights were back on around town, according to Lompoc Locals on the ground.</p>
<h2>Stay safe</h2>
<ul><li>Treat any dark traffic signal as a four-way stop.</li><li>Stay far away from downed poles and lines and report them to the city.</li><li>The storm isn't fully done: the National Weather Service has a Flood Watch for the area until 4 AM Jan 2 and a High Surf Warning until 2 PM Jan 2.</li></ul>
<p>More Lompoc news every Monday: <a href="/subscribe?src=news-power-outage-2027">get the Lompoc Locals email</a>.</p>`
const es = `<p>Lompoc empezó el 2027 a oscuras. Partes del pueblo se quedaron sin luz la mañana de Año Nuevo después de una noche de tormenta, informó KSBY. Para las 7:30 AM el apagón llegaba a la zona de Ocean Avenue y la calle 7.</p>
<p>En North H Street, los semáforos cerca del Motel 6 se apagaron y algunos negocios de la calle cerraron o se quedaron sin luz, mientras otros al otro lado de H Street seguían con electricidad.</p>
<p>Durante la noche, un poste grande de luz cayó sobre una casa en las calles A y Pine. Un portavoz de la ciudad dijo a KSBY que no estaba claro si el poste caído causó el apagón. No se supo de inmediato cuántas casas se quedaron sin luz.</p>
<p>La Ciudad de Lompoc, que opera su propia compañía eléctrica, publicó poco antes de las 9 AM que estaba al tanto de los apagones y trabajando para restablecer la luz. Para media mañana la luz había vuelto en el pueblo, según Lompoc Locals en el lugar.</p>
<h2>Cuídate</h2>
<ul><li>Trata cualquier semáforo apagado como un alto de cuatro vías.</li><li>Mantente lejos de postes y cables caídos y repórtalos a la ciudad.</li><li>La tormenta no ha terminado del todo: el Servicio Meteorológico Nacional tiene una Vigilancia de Inundación hasta las 4 AM del 2 de enero y una Advertencia de Oleaje Alto hasta las 2 PM del 2 de enero.</li></ul>
<p>Más noticias de Lompoc cada lunes: <a href="/es/subscribe?src=news-power-outage-2027">recibe el correo de Lompoc Locals</a>.</p>`
const sources = [
 { url: "https://www.ksby.com/lompoc-valley/power-outage-affects-businesses-traffic-lights-in-lompoc", kind: "outlet", name: "KSBY" },
 { url: "https://forecast.weather.gov/MapClick.php?lat=34.6391&lon=-120.4579", kind: "primary", name: "National Weather Service" },
]
const r = await sql`insert into blog_posts (slug,title,excerpt,content,image_url,category,tags,status,published_at,author_name,meta_description,title_es,excerpt_es,content_es,meta_description_es,sources,created_at,updated_at)
values (${slug}, ${"Power's back in Lompoc after a stormy New Year's morning"},
${"Parts of Lompoc lost power on New Year's morning, a pole came down at A and Pine, and signals went dark on North H Street. The lights are back on."},
${en}, null, 'local-news', ${JSON.stringify(["lompoc power outage","storm","city of lompoc","topic:community"])}::jsonb, 'published', now(), 'Lompoc Locals Team',
${"Lompoc power outage on New Year's morning 2027: pole down at A and Pine, North H Street signals dark, power back on by late morning."},
${"Vuelve la luz en Lompoc tras una mañana de Año Nuevo con tormenta"},
${"Partes de Lompoc se quedaron sin luz la mañana de Año Nuevo, cayó un poste en A y Pine y se apagaron semáforos en North H Street. Ya volvió la luz."},
${es},
${"Apagón en Lompoc la mañana de Año Nuevo 2027: poste caído en A y Pine, semáforos apagados en North H Street, la luz volvió a media mañana."},
${JSON.stringify(sources)}::jsonb, now(), now()) returning id, slug`
console.log(r)

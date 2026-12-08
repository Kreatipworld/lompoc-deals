// Refresh of the Nov 2025 "Where to Eat Breakfast in Lompoc" guide (post 10, slug best-breakfast-lompoc).
// Dec 7 2026: the old text named no business and used a stock photo. Every place, address and hour below
// comes from its Lompoc Locals listing (hours synced from Google; Panadería Don Tacho's from the owner).
// Members first. Cover = our own footage of Panadería Don Tacho (the news post's cover).
// Run (publish): node --env-file=.env.local scripts/blog/best-breakfast-lompoc-2026.mjs
import { neon } from "@neondatabase/serverless"
const sql = neon(process.env.DATABASE_URL)
const SLUG = "best-breakfast-lompoc"

const content = `<p><em>Updated December 7, 2026.</em> Lompoc eats breakfast early. Two bakeries have their cases full by 4:30 AM, the donut shops open before sunrise, and the diners are pouring coffee at 7. Here is where to go, with the hours each place posts, newest to oldest. Tap any name for today's hours, the phone number and a map.</p>

<h2>Pan dulce before sunrise</h2>
<ul>
<li><strong><a href="/biz/panader-a-don-tacho">Panadería Don Tacho</a>, 1133 N H St, Suite B.</strong> Open from 4 AM every day. Traditional Mexican bread baked the traditional way: conchas, telera for tortas, pistachio bread and the little piloncillo puerquitos. Buy your pan and the coffee is on the house. Lompoc's newest panadería, open since November.</li>
<li><strong><a href="/biz/panader-a-la-victoria">Panadería La Victoria</a>, 1001 N A St.</strong> Doors open at 4:30 AM (5 on Sundays). Pan dulce from scratch every day, plus tamales and Sunday churros. A second case at <a href="/biz/panader-a-la-victoria-3">La Victoria #3</a>, 822 E Ocean Ave, Monday to Saturday.</li>
</ul>

<h2>Donuts and the first coffee</h2>
<ul>
<li><strong><a href="/biz/foster-s-family-donuts">Foster's Family Donuts</a>, 1145 N H St.</strong> Frying since 1988, open at 4 AM Tuesday through Sunday. Glazed, filled, twisted and sprinkled, with coffee to go.</li>
<li><strong><a href="/biz/lompoc-donuts">Lompoc Donuts</a>, 400 N H St.</strong> Family-owned since 1998, open at 5 AM. Rotating new flavors next to the classics, craft coffee and tea, breakfast sandwiches.</li>
<li><strong><a href="/biz/bakery">Bakery</a>, 419 W Ocean Ave.</strong> A husband-and-wife shop, open at 5 AM. Fresh donuts and pastries, cakes for the weekend, and a sandwich counter later in the morning.</li>
<li><strong><a href="/biz/south-side-coffee-co">South Side Coffee Co.</a>, 105 S H St.</strong> Open at 5:30 AM on weekdays. A sit-down room with an upstairs loft and local art on the walls; it fills up in the morning.</li>
<li><strong><a href="/biz/coffee-time">Coffee Time</a>, 508 N H St.</strong> Drive-thru from 6 AM. Espresso, Vietnamese coffee, Thai iced tea, scones and breakfast bites without leaving the car.</li>
</ul>

<h2>Diners: eggs, hash browns and pancakes</h2>
<ul>
<li><strong><a href="/biz/the-budget-cafe">The Budget Cafe</a>, 832 E Ocean Ave.</strong> The earliest full breakfast in town, open at 6 AM daily. Omelets, hash browns and pancakes in a classic family diner.</li>
<li><strong><a href="/biz/american-host-restaurant-catering">American Host Restaurant &amp; Catering</a>, 113 N I St.</strong> Since 1982 under the "Hi! Let's Eat" sign. Open at 7 AM, all-day breakfast, hearty portions, blueberry pancakes.</li>
<li><strong><a href="/biz/the-morning-stop">The Morning Stop Restaurant</a>, 129 N V St.</strong> Open at 7 AM every day since 2016. Omelets, pancakes and stacked sandwiches, with dinner Wednesday through Sunday.</li>
<li><strong><a href="/biz/cajun-kitchen-cafe">Cajun Kitchen Cafe</a>, 1508 N H St.</strong> Open 7 AM to 2 PM daily. Omelets and French toast next to eggs over gumbo and house cornbread.</li>
<li><strong><a href="/biz/o-cairns-bistro">O'Cairns Bistro</a>, 940 E Ocean Ave.</strong> The hotel restaurant is open to everyone, from 5 AM on weekdays and 7 AM on weekends, with cooked-to-order breakfast.</li>
<li><strong><a href="/biz/mama-s-caff">Mama's Caffè</a>, 112 S I St.</strong> Wednesday to Sunday from 9 AM. Pancakes, crepes, omelettes, quiche and croissant sandwiches, with Italian plates like arancine from a family that has fed Lompoc for 45 years.</li>
</ul>

<h2>Breakfast burritos and huevos</h2>
<ul>
<li><strong><a href="/biz/tacos-el-tizon-1">Tacos El Tizon 1</a>, 1145 N H St, Suite C.</strong> Open at 9 AM. Breakfast burritos, tortas and huevos rancheros, and menudo for the weekend.</li>
<li><strong><a href="/biz/capulin-eats">Capulín Eats &amp; Provisions</a>, 300 N 12th St.</strong> Tuesday to Saturday from 7 AM in the Sta. Rita Hills Wine Center. Egg sandwiches, tortas, quesadillas and pan dulce, steps from the Wine Ghetto.</li>
<li><strong><a href="/biz/one-room-escapes-coffee">One Room Escapes &amp; Coffee</a>, 113 N A St.</strong> From 8:30 AM Tuesday to Saturday (11 on Sundays). Locally roasted coffee and house-baked cinnamon rolls, with board games on the tables.</li>
</ul>

<h2>Saturday option</h2>
<p>The <a href="/biz/jalama-beach-store">Jalama Beach Store</a> grill opens at 9:30 AM at the end of Jalama Road, in the family's hands since 1978. Breakfast with the ocean in front of you, then the Jalama Burger for lunch.</p>

<h2>Before you go</h2>
<p>Hours above are the ones each business posts and are synced to their <a href="/directory">Lompoc Locals page</a> every month; holidays change them, so tap the page for today. Every bakery, café and diner in town is in the <a href="/category/food-drink">Food &amp; Drink</a> category. All of Lompoc, in one place.</p>`

const contentEs = `<p><em>Actualizado el 7 de diciembre de 2026.</em> Lompoc desayuna temprano. Dos panaderías tienen la vitrina llena desde las 4:30 AM, las donerías abren antes del amanecer y los diners sirven café a las 7. Aquí está adónde ir, con el horario que publica cada lugar, de lo más nuevo a lo más antiguo. Toca cualquier nombre para ver el horario de hoy, el teléfono y el mapa.</p>

<h2>Pan dulce antes del amanecer</h2>
<ul>
<li><strong><a href="/es/biz/panader-a-don-tacho">Panadería Don Tacho</a>, 1133 N H St, Suite B.</strong> Abre a las 4 AM todos los días. Pan mexicano tradicional hecho a la antigua: conchas, telera para tortas, pan de pistache y los puerquitos de piloncillo. Compra tu pan y el café va por cuenta de la casa. La panadería más nueva de Lompoc, abierta desde noviembre.</li>
<li><strong><a href="/es/biz/panader-a-la-victoria">Panadería La Victoria</a>, 1001 N A St.</strong> Abre a las 4:30 AM (5 los domingos). Pan dulce hecho desde cero cada día, además de tamales y churros los domingos. Una segunda vitrina en <a href="/es/biz/panader-a-la-victoria-3">La Victoria #3</a>, 822 E Ocean Ave, de lunes a sábado.</li>
</ul>

<h2>Donas y el primer café</h2>
<ul>
<li><strong><a href="/es/biz/foster-s-family-donuts">Foster's Family Donuts</a>, 1145 N H St.</strong> Friendo donas desde 1988, abre a las 4 AM de martes a domingo. Glaseadas, rellenas, trenzadas y con chispas, con café para llevar.</li>
<li><strong><a href="/es/biz/lompoc-donuts">Lompoc Donuts</a>, 400 N H St.</strong> Negocio familiar desde 1998, abre a las 5 AM. Sabores nuevos que rotan junto a los clásicos, café y té artesanal, sándwiches de desayuno.</li>
<li><strong><a href="/es/biz/bakery">Bakery</a>, 419 W Ocean Ave.</strong> Un negocio de esposo y esposa, abre a las 5 AM. Donas y pan frescos, pasteles para el fin de semana y un mostrador de sándwiches más tarde en la mañana.</li>
<li><strong><a href="/es/biz/south-side-coffee-co">South Side Coffee Co.</a>, 105 S H St.</strong> Abre a las 5:30 AM entre semana. Un salón para sentarse, con un loft arriba y arte local en las paredes; se llena por la mañana.</li>
<li><strong><a href="/es/biz/coffee-time">Coffee Time</a>, 508 N H St.</strong> Servicio en el auto desde las 6 AM. Espresso, café vietnamita, té tailandés helado, scones y bocados de desayuno sin bajarte del carro.</li>
</ul>

<h2>Diners: huevos, hash browns y pancakes</h2>
<ul>
<li><strong><a href="/es/biz/the-budget-cafe">The Budget Cafe</a>, 832 E Ocean Ave.</strong> El desayuno completo más temprano del pueblo, abre a las 6 AM todos los días. Omelets, hash browns y pancakes en un diner familiar clásico.</li>
<li><strong><a href="/es/biz/american-host-restaurant-catering">American Host Restaurant &amp; Catering</a>, 113 N I St.</strong> Desde 1982 bajo el letrero "Hi! Let's Eat". Abre a las 7 AM, desayuno todo el día, porciones generosas, pancakes de arándano.</li>
<li><strong><a href="/es/biz/the-morning-stop">The Morning Stop Restaurant</a>, 129 N V St.</strong> Abre a las 7 AM todos los días desde 2016. Omelets, pancakes y sándwiches bien servidos, con cena de miércoles a domingo.</li>
<li><strong><a href="/es/biz/cajun-kitchen-cafe">Cajun Kitchen Cafe</a>, 1508 N H St.</strong> Abre de 7 AM a 2 PM todos los días. Omelets y French toast junto a huevos sobre gumbo y pan de maíz de la casa.</li>
<li><strong><a href="/es/biz/o-cairns-bistro">O'Cairns Bistro</a>, 940 E Ocean Ave.</strong> El restaurante del hotel está abierto para todos, desde las 5 AM entre semana y las 7 AM los fines de semana, con desayuno hecho al momento.</li>
<li><strong><a href="/es/biz/mama-s-caff">Mama's Caffè</a>, 112 S I St.</strong> De miércoles a domingo desde las 9 AM. Pancakes, crepas, omelettes, quiche y sándwiches en croissant, con platillos italianos como arancine, de una familia que lleva 45 años alimentando a Lompoc.</li>
</ul>

<h2>Burritos de desayuno y huevos</h2>
<ul>
<li><strong><a href="/es/biz/tacos-el-tizon-1">Tacos El Tizon 1</a>, 1145 N H St, Suite C.</strong> Abre a las 9 AM. Burritos de desayuno, tortas y huevos rancheros, y menudo para el fin de semana.</li>
<li><strong><a href="/es/biz/capulin-eats">Capulín Eats &amp; Provisions</a>, 300 N 12th St.</strong> De martes a sábado desde las 7 AM en el Sta. Rita Hills Wine Center. Sándwiches de huevo, tortas, quesadillas y pan dulce, a unos pasos del Wine Ghetto.</li>
<li><strong><a href="/es/biz/one-room-escapes-coffee">One Room Escapes &amp; Coffee</a>, 113 N A St.</strong> Desde las 8:30 AM de martes a sábado (11 los domingos). Café tostado localmente y rollos de canela hechos en casa, con juegos de mesa en las mesas.</li>
</ul>

<h2>Opción de sábado</h2>
<p>La parrilla de <a href="/es/biz/jalama-beach-store">Jalama Beach Store</a> abre a las 9:30 AM al final de Jalama Road, en manos de la misma familia desde 1978. Desayuno con el mar enfrente, y luego la Jalama Burger para el almuerzo.</p>

<h2>Antes de ir</h2>
<p>Los horarios de arriba son los que publica cada negocio y se sincronizan con su <a href="/es/directory">página en Lompoc Locals</a> cada mes; los días festivos los cambian, así que toca la página para ver el de hoy. Todas las panaderías, cafés y diners del pueblo están en la categoría <a href="/es/category/food-drink">Comida y bebida</a>. Todo Lompoc, en un solo lugar.</p>`

const row = {
  title: "Breakfast in Lompoc, CA: 18 Places Open Early, With Hours",
  excerpt: "Panaderías from 4 AM, donut shops before sunrise, diners at 7: every real breakfast spot in Lompoc with the hours it posts, from Panadería Don Tacho to American Host and Jalama Beach.",
  titleEs: "Desayuno en Lompoc, CA: 18 lugares que abren temprano, con horarios",
  excerptEs: "Panaderías desde las 4 AM, donerías antes del amanecer, diners a las 7: cada lugar real de desayuno en Lompoc con el horario que publica, de Panadería Don Tacho a American Host y Jalama Beach.",
  meta: "Where to eat breakfast in Lompoc, CA: 18 bakeries, donut shops, diners and taquerías with the hours they post. Panaderías open at 4 AM, diners at 6 and 7. Updated December 2026.",
  metaEs: "Dónde desayunar en Lompoc, CA: 18 panaderías, donerías, diners y taquerías con el horario que publican. Panaderías desde las 4 AM, diners a las 6 y 7. Actualizado en diciembre de 2026.",
}
const tags = ["breakfast", "bakeries", "donuts", "diners", "coffee", "lompoc", "topic:food"]

const [cover] = await sql`select image_url from blog_posts where slug = 'panaderia-don-tacho-now-open-lompoc'`
if (!cover?.image_url) throw new Error("no Don Tacho cover to reuse")
const [existing] = await sql`select id from blog_posts where slug = ${SLUG}`
if (!existing) throw new Error("post not found")
await sql`update blog_posts set title=${row.title}, excerpt=${row.excerpt}, content=${content}, title_es=${row.titleEs}, excerpt_es=${row.excerptEs},
  content_es=${contentEs}, meta_description=${row.meta}, meta_description_es=${row.metaEs}, tags=${JSON.stringify(tags)}::jsonb, image_url=${cover.image_url},
  updated_at=now() where id=${existing.id}`
console.log("updated", existing.id, cover.image_url)

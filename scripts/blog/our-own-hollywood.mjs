// Story: Our Own, episode 1 — five Hollywood names who grew up in Lompoc (companion to the Dec 21 2026 video).
// Facts + sources = content/social/video/out/our-own-hollywood-dec21/notes.txt. Graphics = the video's own frames
// (scenes are illustrations of empty sets, labeled as such) + the 1927 public-domain photograph of Jacqueline Gadsden.
// Dry run (no writes, prints the post):  DRY=1 node --env-file=.env.local scripts/blog/our-own-hollywood.mjs
// Draft:   node --env-file=.env.local scripts/blog/our-own-hollywood.mjs
// Publish (after the video is posted): REEL=<instagram reel url> PUBLISH=1 node --env-file=.env.local scripts/blog/our-own-hollywood.mjs
import { readFileSync } from "node:fs"
import { put } from "@vercel/blob"
import { neon } from "@neondatabase/serverless"
const sql = neon(process.env.DATABASE_URL)
const SLUG = "our-own-lompoc-to-hollywood"
const DIR = "content/social/video/out/our-own-hollywood-dec21/web"
const COVER = "content/blog/covers/our-own-lompoc-to-hollywood.jpg"
const REEL = process.env.REEL || "https://www.instagram.com/lompoclocals_/"
const publish = process.env.PUBLISH === "1"
const dry = process.env.DRY === "1"
if (publish && !process.env.REEL) throw new Error("set REEL to the posted reel url before publishing")
const [existing] = await sql`select id, image_url, content from blog_posts where slug = ${SLUG}`
const want = ["gadsden", "combs", "hervey", "candaele", "wilson"]
const urls = {}
for (const k of want) {
  const m = existing?.content?.match(new RegExp(`https://[^"]+/blog/our-own-hollywood-${k}-[^"]+\\.jpg`))
  urls[k] = m ? m[0] : dry ? `file://${DIR}/${k}.jpg` : (await put(`blog/our-own-hollywood-${k}.jpg`, readFileSync(`${DIR}/${k}.jpg`), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url
}
const imageUrl = existing?.image_url ?? (dry ? `file://${COVER}` : (await put("blog/our-own-lompoc-to-hollywood-cover.jpg", readFileSync(COVER), { access: "public", contentType: "image/jpeg", addRandomSuffix: true })).url)
const fig = (k, cap) => `<figure><img src="${urls[k]}" alt="${cap.replace(/"/g, "&quot;")}" loading="lazy"><figcaption>${cap}</figcaption></figure>`
const ILL = "Frame from our video. The scene is an illustration, not a real place or person"
const ILL_ES = "Cuadro de nuestro video. La escena es una ilustración, no un lugar ni una persona reales"
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`
const faqHtml = (title, qa) => `<h2>${title}</h2>` + qa.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join("")
const faqLd = (qa) => ({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: qa.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a.replace(/<[^>]+>/g, "") } })) })

const qa = [
  ["Which actors are from Lompoc, California?", "Silent-film actress Jacqueline Gadsden was born in Lompoc in 1900. Jeffrey Combs (Re-Animator, Star Trek) grew up in Lompoc and graduated from Lompoc High School, and Dorien Wilson (The Parkers, Dream On) grew up in Lompoc and started acting in its high schools."],
  ["Who from Lompoc worked on The Golden Girls and The Fresh Prince of Bel-Air?", "Writer and producer Winifred Hervey, who grew up in Lompoc in an Air Force family near Vandenberg. She won an Emmy with The Golden Girls in 1987 and later executive produced The Fresh Prince of Bel-Air."],
  ["Is A League of Their Own connected to Lompoc?", "Yes. Lompoc High graduate Kelly Candaele made the 1987 documentary about the women's professional baseball league his mother, Helen Callaghan, played in. Penny Marshall's 1992 movie is credited as being from a story by Kelly Candaele and Kim Wilson."],
]
const qaEs = [
  ["¿Qué actores son de Lompoc, California?", "La actriz del cine mudo Jacqueline Gadsden nació en Lompoc en 1900. Jeffrey Combs (Re-Animator, Star Trek) creció en Lompoc y se graduó de Lompoc High School, y Dorien Wilson (The Parkers, Dream On) creció en Lompoc y empezó a actuar en sus preparatorias."],
  ["¿Quién de Lompoc trabajó en The Golden Girls y The Fresh Prince of Bel-Air?", "La guionista y productora Winifred Hervey, que creció en Lompoc en una familia de la Fuerza Aérea cerca de Vandenberg. Ganó un Emmy con The Golden Girls en 1987 y después fue productora ejecutiva de The Fresh Prince of Bel-Air."],
  ["¿A League of Their Own tiene que ver con Lompoc?", "Sí. Kelly Candaele, graduado de Lompoc High, hizo en 1987 el documental sobre la liga profesional de béisbol femenil en la que jugó su mamá, Helen Callaghan. La película de Penny Marshall de 1992 tiene el crédito de historia de Kelly Candaele y Kim Wilson."],
]

const members = `<a href="/biz/benchmark-flooring-tile">Benchmark Flooring &amp; Tile</a>, our newest member, flooring and tile with a mobile showroom that comes to your home; <a href="/biz/the-morning-stop">The Morning Stop</a>, breakfast and lunch on North V Street; <a href="/biz/the-waxed-honey">The Waxed Honey</a>, a waxing studio on East Ocean Avenue; and <a href="/biz/vargas-jewelers-trophies-awards">Vargas Jewelers Trophies &amp; Awards</a> on North H Street`
const membersEs = `<a href="/es/biz/benchmark-flooring-tile">Benchmark Flooring &amp; Tile</a>, nuestro miembro más nuevo, pisos y azulejo con sala de muestras móvil que llega a su casa; <a href="/es/biz/the-morning-stop">The Morning Stop</a>, desayunos y almuerzos en North V Street; <a href="/es/biz/the-waxed-honey">The Waxed Honey</a>, estudio de depilación en East Ocean Avenue; y <a href="/es/biz/vargas-jewelers-trophies-awards">Vargas Jewelers Trophies &amp; Awards</a> en North H Street`

const content = `<p>Most people never knew: some of the names on your TV and movie screens grew up right here in Lompoc. This is the first episode of <strong>Our Own</strong>, our series about the people from Lompoc who went on to do big things. Here are five from Hollywood, from a silent-film star born in 1900 to a sitcom actor of the 2000s. Watch the <a href="${REEL}" rel="nofollow">short video</a>, then read the details and the sources.</p>
${fig("gadsden", "Jacqueline Gadsden in 1927. J. Willis Sayre Collection of Theatrical Photographs, University of Washington; public domain")}

<h2>Jacqueline Gadsden · born in Lompoc, 1900</h2>
<p>Jacqueline Gadsden was born in Lompoc on August 3, 1900, and acted in films as a child before her career took off in the 1920s. She is best remembered as the wealthy, haughty "other woman" in Clara Bow's 1927 hit <em>It</em>. She made her last films in 1929, two of them under the name Jane Daly.</p>

<h2>Jeffrey Combs · Lompoc High</h2>
${fig("combs", "The mad-scientist lab. " + ILL)}
<p>Jeffrey Combs was born in Oxnard and raised in Lompoc, and he graduated from Lompoc High School. He is best known as Herbert West, the mad scientist of <em>Re-Animator</em> (1985), and for a long string of <em>Star Trek</em> characters, including Weyoun and Brunt on <em>Deep Space Nine</em> and Shran on <em>Enterprise</em>.</p>

<h2>Winifred Hervey · grew up in Lompoc</h2>
${fig("hervey", "The writers' room. " + ILL)}
<p>Winifred Hervey grew up in Lompoc, where her father served in the Air Force near Vandenberg. She became one of television's top comedy writers and producers: she won an Emmy for Outstanding Comedy Series as a producer of <em>The Golden Girls</em> in 1987, executive produced and wrote for <em>The Fresh Prince of Bel-Air</em>, and created <em>The Steve Harvey Show</em> in 1996.</p>

<h2>Kelly Candaele · Lompoc High</h2>
${fig("candaele", "A 1940s women's ballgame. " + ILL)}
<p>Kelly Candaele went to Lompoc High School. His mother, Helen Callaghan, played five seasons in the All-American Girls Professional Baseball League and won its batting title in 1945. With Kim Wilson, Kelly made the 1987 documentary <em>A League of Their Own</em> about that league. Director Penny Marshall saw it, and her 1992 movie of the same name is credited as being from a story by Kelly Candaele and Kim Wilson. His brother, Casey Candaele, went on to play in the major leagues.</p>

<h2>Dorien Wilson · grew up in Lompoc</h2>
${fig("wilson", "The sitcom soundstage. " + ILL)}
<p>Dorien Wilson grew up in Lompoc and got into acting at Lompoc's high schools. He went on to play Professor Stanley Oglevee on <em>The Parkers</em> (1999–2004), talk-show host Eddie Charles on HBO's <em>Dream On</em>, and Terrence on <em>Sister, Sister</em>.</p>

<h2>Who else made it big?</h2>
<p>We know this list isn't complete. If someone from Lompoc made it in film, TV, music or sports, tell us in the comments on the video and they may be in a future episode of Our Own. For more hometown names, see <a href="/blog/five-people-who-made-lompoc">Five People Who Made Lompoc</a>. This episode was brought to you by Lompoc Locals members ${members}.</p>

${faqHtml("Quick answers", qa)}${ld(faqLd(qa))}

<div class="not-prose my-8 rounded-2xl border border-primary/20 bg-accent p-6">
<p class="text-lg font-bold text-accent-foreground">More Lompoc, every Monday</p>
<p class="mt-1 text-sm text-accent-foreground/85">One email a week with the events, the new places and the stories like this one. Free, no spam, unsubscribe anytime.</p>
<p class="mt-3"><a href="/subscribe?src=story-our-own-hollywood" class="inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground no-underline">Get the Monday email →</a></p>
</div>
<div class="sources"><p>Sources: <a href="https://en.wikipedia.org/wiki/Jacqueline_Gadsden" rel="nofollow">Wikipedia, Jacqueline Gadsden</a> · <a href="https://www.imdb.com/name/nm0300615/bio" rel="nofollow">IMDb, Jacqueline Gadsden</a> · <a href="https://en.wikipedia.org/wiki/Jeffrey_Combs" rel="nofollow">Wikipedia, Jeffrey Combs</a> · <a href="https://en.wikipedia.org/wiki/Lompoc_High_School" rel="nofollow">Wikipedia, Lompoc High School</a> · <a href="https://www.televisionacademy.com/news/online-originals/member-profile/winifred-hervey" rel="nofollow">Television Academy, Winifred Hervey</a> · <a href="https://en.wikipedia.org/wiki/Winifred_Hervey" rel="nofollow">Wikipedia, Winifred Hervey</a> · <a href="https://en.wikipedia.org/wiki/Kelly_Candaele" rel="nofollow">Wikipedia, Kelly Candaele</a> · <a href="https://en.wikipedia.org/wiki/A_League_of_Their_Own" rel="nofollow">Wikipedia, A League of Their Own</a> · <a href="https://www.mlb.com/news/a-league-of-their-own-based-on-true-story" rel="nofollow">MLB.com</a> · <a href="https://en.wikipedia.org/wiki/Dorien_Wilson" rel="nofollow">Wikipedia, Dorien Wilson</a> · <a href="https://www.encyclopedia.com/education/news-wires-white-papers-and-books/wilson-dorien" rel="nofollow">Encyclopedia.com, Dorien Wilson</a>. Gadsden photograph: J. Willis Sayre Collection, University of Washington, public domain via Wikimedia Commons. Other pictures are illustrations.</p></div>`

const contentEs = `<p>Casi nadie lo sabía: algunos de los nombres que salen en la tele y en el cine crecieron aquí mismo en Lompoc. Este es el primer episodio de <strong>Our Own</strong> (Los nuestros), nuestra serie sobre la gente de Lompoc que llegó lejos. Aquí van cinco de Hollywood, desde una estrella del cine mudo nacida en 1900 hasta un actor de comedia de los 2000. Mira el <a href="${REEL}" rel="nofollow">video corto</a> y luego lee los detalles y las fuentes.</p>
${fig("gadsden", "Jacqueline Gadsden en 1927. Colección J. Willis Sayre de fotografías teatrales, Universidad de Washington; dominio público")}

<h2>Jacqueline Gadsden · nacida en Lompoc, 1900</h2>
<p>Jacqueline Gadsden nació en Lompoc el 3 de agosto de 1900 y actuó en películas desde niña, antes de que su carrera despegara en los años veinte. Se le recuerda sobre todo como la "otra mujer", rica y altiva, en <em>It</em>, el éxito de Clara Bow de 1927. Hizo sus últimas películas en 1929, dos de ellas con el nombre de Jane Daly.</p>

<h2>Jeffrey Combs · Lompoc High</h2>
${fig("combs", "El laboratorio del científico loco. " + ILL_ES)}
<p>Jeffrey Combs nació en Oxnard y creció en Lompoc, y se graduó de Lompoc High School. Es famoso por Herbert West, el científico loco de <em>Re-Animator</em> (1985), y por una larga lista de personajes de <em>Star Trek</em>, como Weyoun y Brunt en <em>Deep Space Nine</em> y Shran en <em>Enterprise</em>.</p>

<h2>Winifred Hervey · creció en Lompoc</h2>
${fig("hervey", "El cuarto de guionistas. " + ILL_ES)}
<p>Winifred Hervey creció en Lompoc, donde su papá servía en la Fuerza Aérea cerca de Vandenberg. Llegó a ser una de las guionistas y productoras de comedia más importantes de la televisión: ganó el Emmy a Mejor Serie de Comedia como productora de <em>The Golden Girls</em> en 1987, fue productora ejecutiva y guionista de <em>The Fresh Prince of Bel-Air</em> y creó <em>The Steve Harvey Show</em> en 1996.</p>

<h2>Kelly Candaele · Lompoc High</h2>
${fig("candaele", "Un partido de béisbol femenil de los años cuarenta. " + ILL_ES)}
<p>Kelly Candaele estudió en Lompoc High School. Su mamá, Helen Callaghan, jugó cinco temporadas en la All-American Girls Professional Baseball League y ganó el título de bateo en 1945. Con Kim Wilson, Kelly hizo en 1987 el documental <em>A League of Their Own</em> sobre esa liga. La directora Penny Marshall lo vio, y su película de 1992 con el mismo nombre tiene el crédito de historia de Kelly Candaele y Kim Wilson. Su hermano, Casey Candaele, llegó a jugar en las Grandes Ligas.</p>

<h2>Dorien Wilson · creció en Lompoc</h2>
${fig("wilson", "El foro de una comedia. " + ILL_ES)}
<p>Dorien Wilson creció en Lompoc y empezó a actuar en las preparatorias de Lompoc. Después fue el profesor Stanley Oglevee en <em>The Parkers</em> (1999–2004), el conductor Eddie Charles en <em>Dream On</em> de HBO y Terrence en <em>Sister, Sister</em>.</p>

<h2>¿Quién más llegó lejos?</h2>
<p>Sabemos que esta lista no está completa. Si alguien de Lompoc triunfó en el cine, la tele, la música o los deportes, cuéntanos en los comentarios del video y puede salir en un próximo episodio. Para más nombres del pueblo, lee <a href="/es/blog/five-people-who-made-lompoc">Cinco personas que hicieron Lompoc</a>. Este episodio te lo traen los miembros de Lompoc Locals ${membersEs}.</p>

${faqHtml("Respuestas rápidas", qaEs)}${ld(faqLd(qaEs))}

<div class="not-prose my-8 rounded-2xl border border-primary/20 bg-accent p-6">
<p class="text-lg font-bold text-accent-foreground">Más Lompoc, cada lunes</p>
<p class="mt-1 text-sm text-accent-foreground/85">Un correo por semana con los eventos, los lugares nuevos y historias como esta. Gratis, sin spam, cancela cuando quieras.</p>
<p class="mt-3"><a href="/es/subscribe?src=story-our-own-hollywood" class="inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground no-underline">Quiero el correo del lunes →</a></p>
</div>
<div class="sources"><p>Fuentes: <a href="https://en.wikipedia.org/wiki/Jacqueline_Gadsden" rel="nofollow">Wikipedia, Jacqueline Gadsden</a> · <a href="https://www.imdb.com/name/nm0300615/bio" rel="nofollow">IMDb</a> · <a href="https://en.wikipedia.org/wiki/Jeffrey_Combs" rel="nofollow">Wikipedia, Jeffrey Combs</a> · <a href="https://en.wikipedia.org/wiki/Lompoc_High_School" rel="nofollow">Wikipedia, Lompoc High School</a> · <a href="https://www.televisionacademy.com/news/online-originals/member-profile/winifred-hervey" rel="nofollow">Television Academy</a> · <a href="https://en.wikipedia.org/wiki/Winifred_Hervey" rel="nofollow">Wikipedia, Winifred Hervey</a> · <a href="https://en.wikipedia.org/wiki/Kelly_Candaele" rel="nofollow">Wikipedia, Kelly Candaele</a> · <a href="https://en.wikipedia.org/wiki/A_League_of_Their_Own" rel="nofollow">Wikipedia, A League of Their Own</a> · <a href="https://www.mlb.com/news/a-league-of-their-own-based-on-true-story" rel="nofollow">MLB.com</a> · <a href="https://en.wikipedia.org/wiki/Dorien_Wilson" rel="nofollow">Wikipedia, Dorien Wilson</a> · <a href="https://www.encyclopedia.com/education/news-wires-white-papers-and-books/wilson-dorien" rel="nofollow">Encyclopedia.com</a>. Foto de Gadsden: Colección J. Willis Sayre, Universidad de Washington, dominio público vía Wikimedia Commons. Las demás imágenes son ilustraciones.</p></div>`

const row = {
  title: "Our Own: Five Hollywood Names Who Grew Up in Lompoc",
  excerpt: "A silent-film star born here in 1900, the mad scientist of Re-Animator, a Golden Girls Emmy winner, the man behind A League of Their Own and a star of The Parkers: five Hollywood names from Lompoc, with sources.",
  titleEs: "Los nuestros: cinco nombres de Hollywood que crecieron en Lompoc",
  excerptEs: "Una estrella del cine mudo nacida aquí en 1900, el científico loco de Re-Animator, una ganadora del Emmy con The Golden Girls, el creador de la historia de A League of Their Own y un actor de The Parkers: cinco nombres de Hollywood de Lompoc, con fuentes.",
  meta: "Famous people from Lompoc, CA in film and TV: Jacqueline Gadsden (born 1900), Jeffrey Combs (Lompoc High), Winifred Hervey (The Golden Girls), Kelly Candaele (A League of Their Own) and Dorien Wilson (The Parkers).",
  metaEs: "Gente famosa de Lompoc, CA en el cine y la tele: Jacqueline Gadsden (nacida en 1900), Jeffrey Combs (Lompoc High), Winifred Hervey (The Golden Girls), Kelly Candaele (A League of Their Own) y Dorien Wilson (The Parkers).",
}
const tags = ["history", "our own", "famous people", "hollywood", "lompoc high", "video", "topic:history"]
const sources = [
  { name: "Wikipedia: Jacqueline Gadsden", url: "https://en.wikipedia.org/wiki/Jacqueline_Gadsden", kind: "outlet" },
  { name: "IMDb: Jacqueline Gadsden", url: "https://www.imdb.com/name/nm0300615/bio", kind: "outlet" },
  { name: "Wikipedia: Jeffrey Combs", url: "https://en.wikipedia.org/wiki/Jeffrey_Combs", kind: "outlet" },
  { name: "Wikipedia: Lompoc High School", url: "https://en.wikipedia.org/wiki/Lompoc_High_School", kind: "outlet" },
  { name: "Television Academy: Winifred Hervey", url: "https://www.televisionacademy.com/news/online-originals/member-profile/winifred-hervey", kind: "primary" },
  { name: "Wikipedia: Winifred Hervey", url: "https://en.wikipedia.org/wiki/Winifred_Hervey", kind: "outlet" },
  { name: "Wikipedia: Kelly Candaele", url: "https://en.wikipedia.org/wiki/Kelly_Candaele", kind: "outlet" },
  { name: "Wikipedia: A League of Their Own", url: "https://en.wikipedia.org/wiki/A_League_of_Their_Own", kind: "outlet" },
  { name: "MLB.com: A League of Their Own based on a true story", url: "https://www.mlb.com/news/a-league-of-their-own-based-on-true-story", kind: "outlet" },
  { name: "Wikipedia: Dorien Wilson", url: "https://en.wikipedia.org/wiki/Dorien_Wilson", kind: "outlet" },
  { name: "Encyclopedia.com: Dorien Wilson", url: "https://www.encyclopedia.com/education/news-wires-white-papers-and-books/wilson-dorien", kind: "outlet" },
]
if (dry) {
  console.log("DRY RUN (no writes):", existing ? `would update ${existing.id}` : "would insert", SLUG)
  console.log(row.title, "|", row.titleEs); console.log("images:", Object.values(urls).concat(imageUrl).join("\n  "))
  console.log("EN chars", content.length, "ES chars", contentEs.length, "FAQ", qa.length, qaEs.length, "sources", sources.length)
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

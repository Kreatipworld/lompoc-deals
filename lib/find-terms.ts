/**
 * Curated "find" pages — one indexable landing page per word people actually
 * search for on the site (search_run analytics: pizza, tacos, coffee, …).
 *
 * Each page runs the same word matcher as /search, shows Growth/Plus members
 * first, and carries a short intro in our own voice. This is how a search word
 * becomes a page that ranks and earns links instead of a throwaway results URL.
 * Add a term here when the admin "Words people search" card shows a word with
 * no page yet.
 */

export type FindTerm = {
  /** URL segment: /find/<slug> */
  slug: string
  /** Words fed to the site search matcher (English — the matcher runs on English text). */
  query: string
  /** Other spellings people type; matched against lowercased search input. */
  aliases: string[]
  /** "businesses" lists matching places; "events" lists upcoming events instead. */
  kind: "businesses" | "events"
  /** Business slugs the matcher pulls in but that don't belong (curated by hand). */
  exclude?: string[]
  /** Business slugs we know belong even if the words never appear in their listing. */
  include?: string[]
  /** true: the page lists ONLY `include` (the matcher pulls every realtor into "rentals"). */
  exclusive?: boolean
  /** events only: restrict to one feed (e.g. "launch-library" for rocket launches). */
  eventSource?: string
  /** events only: how far ahead to look (default 7 days). */
  eventWindowDays?: number
  /** events only: restrict to one event category (e.g. "sports"). */
  eventCategory?: string
  /** Optional category chip to offer under the results. */
  category?: string
  title: { en: string; es: string }
  intro: { en: string; es: string }
  /**
   * What the listed places are called ("restaurants"). When set, the page adds a
   * Q&A block whose answers are computed from the list itself (count, members,
   * places with deals) — true by construction, with FAQPage JSON-LD (Oct 17 2026).
   */
  noun?: { en: string; es: string }
  /**
   * A Route (Nov 17 2026): the page behind a Route video. `stops` are business slugs in
   * driving order and the page keeps that order (no members-first sort); each stop shows
   * today's hours and a numbered pin. Set `include` to the same slugs with `exclusive: true`.
   */
  route?: {
    stops: string[]
    /** The question the video's caption asks; closes the page too (comments are the engine). */
    question: { en: string; es: string }
  }
}

export const FIND_TERMS: FindTerm[] = [
  {
    slug: "pizza",
    query: "pizza",
    aliases: ["pizzas", "pizzeria", "pizza near downtown", "pizza near me"],
    kind: "businesses",
    category: "food-drink",
    title: { en: "Pizza in Lompoc", es: "Pizza en Lompoc" },
    intro: {
      en: "Pizza is the most searched word on Lompoc Locals, and the town has more than one answer: wood-fired pies, family pizzerias, delivery on a Friday night, and a slice on the way home. Every place below is in Lompoc, with its own hours, phone, and current deals.",
      es: "Pizza es la palabra más buscada en Lompoc Locals, y el pueblo tiene más de una respuesta: pizzas a la leña, pizzerías familiares, entrega un viernes por la noche y una rebanada camino a casa. Cada lugar de abajo está en Lompoc, con sus horarios, teléfono y ofertas actuales.",
    },
  },
  {
    slug: "tacos",
    query: "tacos",
    aliases: ["taco", "taqueria", "taquería", "street tacos"],
    kind: "businesses",
    category: "food-drink",
    title: { en: "Tacos in Lompoc", es: "Tacos en Lompoc" },
    intro: {
      en: "Lompoc takes its tacos seriously, from taquerías on H Street to trucks that locals follow by name. These are the places in town that make them, with hours, addresses, and whatever specials they are running this week.",
      es: "En Lompoc los tacos se toman en serio, desde las taquerías de la calle H hasta los trocas que la gente sigue por nombre. Estos son los lugares del pueblo que los preparan, con horarios, direcciones y las promociones de esta semana.",
    },
  },
  {
    slug: "coffee",
    query: "coffee",
    aliases: ["cafe", "café", "coffee shop", "espresso", "latte"],
    kind: "businesses",
    category: "food-drink",
    // A coworking space whose page mentions its coffee bar ranked first as a member (Oct 7 2026).
    exclude: ["launchpad-lompoc"],
    title: { en: "Coffee in Lompoc", es: "Café en Lompoc" },
    intro: {
      en: "Morning in Lompoc runs on coffee. Independent cafés, drive-through espresso, and bakeries that pour a good cup all sit within a few minutes of each other. Here is where locals get theirs, with hours so you know who opens early.",
      es: "Las mañanas en Lompoc funcionan con café. Cafeterías independientes, espresso para llevar y panaderías con buen café están a pocos minutos entre sí. Aquí es donde la gente del pueblo toma el suyo, con horarios para saber quién abre temprano.",
    },
  },
  {
    slug: "mexican-food",
    query: "mexican",
    aliases: ["mexican food", "comida mexicana", "burrito", "burritos", "carnitas"],
    kind: "businesses",
    category: "food-drink",
    title: { en: "Mexican Food in Lompoc", es: "Comida mexicana en Lompoc" },
    intro: {
      en: "Mexican food is the heart of eating out in Lompoc: family restaurants, taquerías, panaderías, and markets with a hot counter. This page gathers the places in town that make it, so you can compare hours and deals in one look.",
      es: "La comida mexicana es el corazón de salir a comer en Lompoc: restaurantes familiares, taquerías, panaderías y mercados con comida caliente. Esta página reúne los lugares del pueblo que la preparan, para comparar horarios y ofertas de un vistazo.",
    },
  },
  {
    slug: "asian-food",
    query: "asian",
    aliases: ["asian food", "thai", "chinese", "sushi", "japanese", "pho", "vietnamese", "ramen"],
    kind: "businesses",
    category: "food-drink",
    title: { en: "Asian Food in Lompoc", es: "Comida asiática en Lompoc" },
    intro: {
      en: "Thai curry, sushi, noodle bowls, and Chinese takeout are all here in Lompoc, most of them family-run and a short drive from anywhere in town. These are the Asian restaurants locals search for, with hours and current specials.",
      es: "Curry tailandés, sushi, tazones de fideos y comida china para llevar están aquí en Lompoc, casi todos negocios familiares a pocos minutos de cualquier punto del pueblo. Estos son los restaurantes asiáticos que la gente busca, con horarios y promociones actuales.",
    },
  },
  {
    slug: "plumbing",
    query: "plumbing",
    aliases: ["plumber", "plumbers", "plomero", "plomería", "water heater", "drain"],
    kind: "businesses",
    category: "construction",
    title: { en: "Plumbers in Lompoc", es: "Plomeros en Lompoc" },
    intro: {
      en: "Hard water, old pipes, and a water heater that quits on a cold morning: Lompoc keeps its plumbers busy. These are local plumbing companies that serve Lompoc and Vandenberg Village, with phone numbers you can call today.",
      es: "Agua dura, tuberías viejas y un calentador que falla en una mañana fría: Lompoc mantiene ocupados a sus plomeros. Estas son empresas locales de plomería que atienden Lompoc y Vandenberg Village, con teléfonos para llamar hoy mismo.",
    },
  },
  {
    slug: "pest-control",
    query: "pest control",
    aliases: ["pest", "exterminator", "termites", "ants", "control de plagas", "fumigación"],
    kind: "businesses",
    category: "services",
    title: { en: "Pest Control in Lompoc", es: "Control de plagas en Lompoc" },
    intro: {
      en: "Ants after the first rain, termites in older homes, gophers in the yard: pest problems in Lompoc are seasonal and local. Here are the pest control companies that work in town, with contact details so you can get a quote quickly.",
      es: "Hormigas después de la primera lluvia, termitas en casas antiguas, tuzas en el patio: las plagas en Lompoc son cosa de temporada y del lugar. Aquí están las empresas de control de plagas que trabajan en el pueblo, con datos de contacto para pedir cotización rápido.",
    },
  },
  {
    slug: "hair-and-barber",
    query: "barber",
    aliases: ["barbershop", "barber shop", "haircut", "hair salon", "salon", "hair", "barbería", "peluquería", "corte de pelo"],
    kind: "businesses",
    category: "health-beauty",
    title: { en: "Barbers & Hair Salons in Lompoc", es: "Barberías y salones en Lompoc" },
    intro: {
      en: "A good cut in Lompoc is a neighborhood thing: barbershops where the chairs are always full, salons that book out on weekends, and stylists people follow from shop to shop. These are the barbers and hair salons in town, with hours and booking details.",
      es: "Un buen corte en Lompoc es cosa de barrio: barberías con las sillas siempre llenas, salones que se llenan los fines de semana y estilistas que la gente sigue de local en local. Estas son las barberías y salones del pueblo, con horarios y datos para reservar.",
    },
  },
  {
    slug: "auto-repair",
    query: "auto repair",
    aliases: ["mechanic", "mechanics", "auto shop", "car repair", "smog", "automotive service", "mecánico", "taller"],
    kind: "businesses",
    category: "auto",
    include: ["in-out-tires-lpc", "automotive-service-center-of-lompoc"],
    noun: { en: "auto repair shops", es: "talleres mecánicos" },
    title: { en: "Auto Repair in Lompoc", es: "Talleres mecánicos en Lompoc" },
    intro: {
      en: "Between the commute to Vandenberg and trips over the hill, Lompoc cars work hard. These are the local mechanics, tire shops, and smog stations in town, with phone numbers and hours so you can get back on the road.",
      es: "Entre el viaje diario a Vandenberg y las salidas por la carretera, los carros de Lompoc trabajan duro. Estos son los mecánicos, llanteras y centros de smog del pueblo, con teléfonos y horarios para volver al camino.",
    },
  },
  {
    slug: "notary",
    query: "notary",
    aliases: ["notary public", "notario", "notaría", "mobile notary"],
    kind: "businesses",
    category: "services",
    title: { en: "Notary Services in Lompoc", es: "Notarios en Lompoc" },
    intro: {
      en: "Closing on a house, signing a power of attorney, or sending papers abroad usually needs a notary the same day. These are the notary services available in Lompoc, including businesses that offer notarization alongside other services.",
      es: "Cerrar la compra de una casa, firmar un poder o enviar papeles al extranjero casi siempre requiere un notario el mismo día. Estos son los servicios de notario disponibles en Lompoc, incluidos negocios que notarizan junto con otros servicios.",
    },
  },
  {
    slug: "wine-tasting",
    query: "wine",
    aliases: ["wine tasting", "winery", "wineries", "tasting room", "wine ghetto", "vino", "cata de vinos"],
    kind: "businesses",
    category: "wineries",
    title: { en: "Wine Tasting in Lompoc", es: "Cata de vinos en Lompoc" },
    intro: {
      en: "Lompoc's tasting rooms sit in an industrial park locals call the Wine Ghetto, where winemakers pour Sta. Rita Hills Pinot Noir and Chardonnay a few steps from the barrels. These are the wineries and tasting rooms in town, with hours for a weekend afternoon.",
      es: "Las salas de cata de Lompoc están en un parque industrial que la gente llama el Wine Ghetto, donde los productores sirven Pinot Noir y Chardonnay de Sta. Rita Hills a pasos de las barricas. Estas son las vinícolas y salas de cata del pueblo, con horarios para una tarde de fin de semana.",
    },
  },
  {
    slug: "things-to-do-tonight",
    query: "tonight",
    aliases: ["things to do", "things to do tonight", "tonight", "what to do", "events tonight", "this weekend", "qué hacer", "esta noche"],
    kind: "events",
    title: { en: "Things to Do in Lompoc Tonight", es: "Qué hacer en Lompoc esta noche" },
    intro: {
      en: "Live music, a home game, a gallery opening, a rocket launch you can watch from the driveway: something is usually happening in Lompoc tonight. This page lists what is on this week, pulled from the same calendar as This Week, and it updates on its own.",
      es: "Música en vivo, un partido en casa, una inauguración en la galería, un lanzamiento de cohete que se ve desde la entrada de la casa: casi siempre hay algo en Lompoc esta noche. Esta página muestra lo que hay esta semana, del mismo calendario que Esta semana, y se actualiza sola.",
    },
  },
  {
    slug: "waxing",
    query: "waxing",
    aliases: ["wax", "brazilian wax", "eyebrow waxing", "body waxing", "depilación", "cera"],
    kind: "businesses",
    exclude: ["franks-mobile-detailing", "jeffrey-s-mobile-detailing", "lompoc-car-wash-detail"],
    category: "health-beauty",
    title: { en: "Waxing in Lompoc", es: "Depilación con cera en Lompoc" },
    intro: {
      en: "Brows, lips, legs, or a full body wax before a trip: Lompoc has estheticians and salons that book by appointment and take walk-ins when the chair is free. These are the local places that offer waxing, with hours and phone numbers so you can check availability before you drive over.",
      es: "Cejas, labio, piernas o cuerpo completo antes de un viaje: en Lompoc hay esteticistas y salones que atienden con cita y reciben sin cita cuando hay espacio. Estos son los lugares locales que ofrecen depilación con cera, con horarios y teléfonos para confirmar antes de ir.",
    },
  },
  {
    slug: "electrician",
    query: "electrician",
    aliases: ["electrician", "electricians", "electric", "electrical", "electrical contractor", "electricista", "electricistas", "eléctrico", "electricidad"],
    kind: "businesses",
    category: "construction",
    // The word matcher pulls in every trade that mentions "electrical" work (plumbers, painters,
    // builders); this page lists only the electrical contractors.
    include: ["debolt-electric", "net-construct-electric", "rare-electric", "steve-childs-electric", "watt-electric", "weber-electric", "wolf-electric-co", "yanez-electric-inc"],
    exclusive: true,
    title: { en: "Electricians in Lompoc", es: "Electricistas en Lompoc" },
    intro: {
      en: "A panel upgrade, a new circuit for the garage, or lights that flicker every time the dryer runs: these are local electrical contractors serving Lompoc and Vandenberg Village. Call a few, compare, and keep the number handy.",
      es: "Un cambio de panel, un circuito nuevo para la cochera o luces que parpadean cada vez que corre la secadora: estos son contratistas eléctricos locales que atienden Lompoc y Vandenberg Village. Llama a varios, compara y guarda el número.",
    },
  },
  {
    slug: "breakfast",
    query: "breakfast",
    aliases: ["breakfast", "breakfast near me", "brunch", "breakfast burrito", "pancakes", "desayuno", "desayunos", "almuerzo temprano"],
    kind: "businesses",
    category: "food-drink",
    // Hotels match on "free breakfast" for guests; this page is for places that serve the public.
    exclude: ["inn-at-highway-1", "inn-of-lompoc", "lompoc-valley-inn-suites", "lotus-of-lompoc-a-great-hospitality-inn", "o-cairns-inn-suites"],
    title: { en: "Breakfast in Lompoc", es: "Desayuno en Lompoc" },
    intro: {
      en: "Breakfast burritos before a shift on base, pancakes after Saturday soccer, a pastry with the first coffee of the day: Lompoc starts early. These are local spots serving breakfast around town.",
      es: "Burritos de desayuno antes del turno en la base, hotcakes después del fútbol del sábado, un pan dulce con el primer café del día: Lompoc empieza temprano. Estos son lugares locales que sirven desayuno en la ciudad.",
    },
  },
  {
    slug: "window-replacement",
    query: "windows glass",
    aliases: ["window replacement", "window replacements", "windows", "glass", "window repair", "glass repair", "ventanas", "vidrios"],
    kind: "businesses",
    category: "construction",
    exclude: ["valley-autoglass", "kaizen-collision-center"],
    title: { en: "Window Replacement in Lompoc", es: "Reemplazo de ventanas en Lompoc" },
    intro: {
      en: "Fog between the panes, a cracked slider, or single-pane windows that let the Lompoc wind straight in: replacing them is one of the few home projects that pays back on the utility bill. These are the local glass and window companies that measure, replace, and repair, with numbers to call for a quote.",
      es: "Vaho entre los vidrios, una corredera rota o ventanas de un solo panel que dejan pasar el viento de Lompoc: cambiarlas es de los pocos proyectos de casa que se recuperan en la factura de luz. Estas son las empresas locales de vidrio y ventanas que miden, reemplazan y reparan, con teléfonos para pedir presupuesto.",
    },
  },
  {
    slug: "charcuterie",
    query: "charcuterie cheese board",
    aliases: ["charcuterie board", "charcuterie boards", "cheese board", "grazing board", "grazing table", "tabla de quesos", "tabla de embutidos"],
    kind: "businesses",
    category: "food-drink",
    include: ["cat-s-market-deli", "spencers-fresh-market-lompoc", "vons-lompoc"],
    title: { en: "Charcuterie Boards in Lompoc", es: "Tablas de quesos y embutidos en Lompoc" },
    intro: {
      en: "A wine night in the Wine Ghetto, a baby shower, a game-day spread: charcuterie has become the Lompoc way to feed a crowd without cooking. These are the local makers, markets, and shops where you can order a board or pick up the cheeses and cured meats to build your own.",
      es: "Una noche de vino en el Wine Ghetto, un baby shower, una tarde de partido: la tabla de quesos y embutidos se volvió la forma lompocana de alimentar a un grupo sin cocinar. Estos son los negocios locales donde puedes encargar una tabla o comprar los quesos y embutidos para armar la tuya.",
    },
  },
  {
    slug: "lunch",
    query: "lunch",
    aliases: ["lunch", "lunch near me", "lunch specials", "where to eat lunch", "almuerzo", "lonche", "comida", "quick lunch", "lunch spots"],
    kind: "businesses",
    category: "food-drink",
    include: [
      // Members first (the page sorts members to the top anyway)
      "eddies-grill", "tacos-y-mariscos-el-culichi", "toro-loco", "sweet-baking-co", "jasper-s", "eye-on-i", "bowl-and-soul",
      // Every other local kitchen open through the midday window (chains left off on purpose)
      "alfie-s-fish-chips", "angela-s-restaurant", "old-town-kitchen-bar", "chow-ya", "burritos-lalo", "mr-taco-lompoc",
      "thai-cuisine", "super-grill", "pj-s-deli", "dogfather-s-hot-dogs", "mariscos-el-palmar", "florianos-mexican-food",
      "sake-sushi-lompoc", "wild-west-pizza-grill", "capulin-eats", "izzie-s-foodies-place", "susi-s-kitchen",
      "taqueria-don-tacho", "cajun-kitchen-cafe", "american-host-restaurant-catering", "rice-bowl", "happy-mediterranean",
      "grill-chill-senor-taco", "la-reyna", "suvans-kitchen", "dong-hae-sushi", "mi-amore-pizza-and-pasta",
      "tacos-y-mariscos-la-michoacana", "taqueria-la-mision", "tacos-el-tizon-1", "bravo-pizza", "fatte-s-pizza-of-lompoc",
      "pizza-garden", "flare-lompoc", "tom-s", "el-toro-bronco", "dave-s-place", "johnny-s-bar-grill",
      "south-side-coffee-co", "mama-s-caff", "carbaugh-s-corner-market-deli", "the-santi-s-bakery-deli",
      "savory-sweet-eats", "the-budget-cafe", "eddie-s-grill-village", "tacos-y-mariscos-el-culichi-2",
      "the-hook-and-slice", "ocean-s-seven-caf", "pink-pig-bbq", "valle-eatery-bar", "wicked-shamrock",
    ],
    title: { en: "Lunch in Lompoc", es: "Almuerzo en Lompoc" },
    intro: {
      en: "You have about an hour and you have had the same thing three days running. This is every local kitchen in Lompoc serving the midday hour, from taquerías on H Street to the deli counter, the fish fry, and the trailer with a line at noon. Our picks are first, then the rest of the town. Hours and phone numbers are on every page, so check before you drive.",
      es: "Tienes como una hora y llevas tres días comiendo lo mismo. Estas son las cocinas locales de Lompoc que sirven al mediodía, desde las taquerías de la calle H hasta el mostrador de la delicatessen, el pescado frito y la troca con fila a las doce. Primero nuestras recomendaciones, luego el resto del pueblo. Cada página trae horarios y teléfono, así que revisa antes de manejar.",
    },
  },
  {
    slug: "dinner",
    query: "dinner",
    aliases: ["dinner", "dinner near me", "where to eat dinner", "dinner tonight", "cena", "restaurantes abiertos", "late night food", "open late"],
    kind: "businesses",
    category: "food-drink",
    include: [
      // Members first (the page sorts members to the top anyway)
      "jasper-s", "hangar-7-social-house", "toro-loco", "eddies-grill", "tacos-y-mariscos-el-culichi", "eye-on-i",
      // Every other local kitchen still serving through the dinner hour (chains left off on purpose)
      "old-town-kitchen-bar", "la-botte-italian-restaurant", "glazes-smokehouse-bbq", "hoptions-taproom",
      "noble-grub", "pch-street", "cinco-de-mayo", "valle-eatery-bar", "wicked-shamrock", "pour-decisions-cocktail-bar",
      "johnny-s-bar-grill", "alfie-s-fish-chips", "angela-s-restaurant", "chow-ya", "sake-sushi-lompoc",
      "dong-hae-sushi", "thai-cuisine", "wild-west-pizza-grill", "fatte-s-pizza-of-lompoc", "bravo-pizza",
      "pizza-garden", "mi-amore-pizza-and-pasta", "flare-lompoc", "burritos-lalo", "mr-taco-lompoc",
      "mariscos-el-palmar", "tacos-el-tizon-1", "taqueria-don-tacho", "taqueria-la-mision",
      "tacos-y-mariscos-la-michoacana", "tacos-y-mariscos-el-culichi-2", "florianos-mexican-food", "la-reyna",
      "el-toro-bronco", "grill-chill-senor-taco", "super-grill", "suvans-kitchen", "susi-s-kitchen",
      "izzie-s-foodies-place", "happy-mediterranean", "dave-s-place", "eddie-s-grill-village", "tom-s",
      "south-side-coffee-co", "carbaugh-s-corner-market-deli", "the-budget-cafe",
    ],
    title: { en: "Dinner in Lompoc", es: "Cena en Lompoc" },
    intro: {
      en: "Friday night, and the question is the same one it always is. These are the local kitchens still serving dinner in Lompoc, from the taquerías and the sushi counters to Old Town, the smokehouse, and the places that keep the kitchen open late. Our picks are first, then the rest of the town. Every page has hours and a phone number, so call ahead on a busy night.",
      es: "Viernes por la noche y la pregunta es la de siempre. Estas son las cocinas locales que siguen sirviendo cena en Lompoc, desde las taquerías y las barras de sushi hasta Old Town, el ahumadero y los lugares que cierran tarde. Primero nuestras recomendaciones, luego el resto del pueblo. Cada página trae horario y teléfono, así que llama antes en una noche ocupada.",
    },
  },
  {
    slug: "rocket-launch",
    query: "rocket launch",
    aliases: ["rocket launch", "rocket launches", "launch", "launches", "vandenberg launch", "spacex", "falcon 9", "starlink", "lanzamiento", "lanzamiento de cohete", "cohete"],
    kind: "events",
    eventSource: "launch-library",
    eventWindowDays: 60,
    title: { en: "Rocket Launches from Vandenberg", es: "Lanzamientos de cohetes desde Vandenberg" },
    intro: {
      en: "Lompoc is the closest town to Vandenberg Space Force Base, which is why a rumble in the evening usually means a Falcon 9 heading to orbit. This page lists the upcoming launches on the calendar with their current windows. Times shift often, so check back the day of and step outside a few minutes early.",
      es: "Lompoc es el pueblo más cercano a la Base de la Fuerza Espacial Vandenberg, por eso un retumbo en la tarde casi siempre es un Falcon 9 rumbo a órbita. Esta página muestra los próximos lanzamientos del calendario con sus ventanas actuales. Los horarios cambian seguido, así que revisa el mismo día y sal unos minutos antes.",
    },
  },
  {
    slug: "football",
    query: "football",
    aliases: ["football", "high school football", "friday night lights", "braves", "lompoc braves", "conquistadores", "conqs", "cabrillo football", "lompoc football", "big game", "fútbol americano", "lompoc high football", "braves football", "cabrillo conquistadores", "football scores", "football schedule", "football games"],
    kind: "events",
    eventCategory: "sports",
    eventWindowDays: 21,
    title: { en: "Lompoc High School Football", es: "Fútbol americano de Lompoc" },
    intro: {
      en: "Friday nights in Lompoc belong to two programs: the Lompoc Braves at Huyck Stadium and the Cabrillo Conquistadores. This page keeps the next games on the calendar with kickoff times and where to be, and links the game stories from the Lompoc News desk as they land.",
      es: "Los viernes por la noche en Lompoc son de dos programas: los Lompoc Braves en el Huyck Stadium y los Cabrillo Conquistadores. Esta página mantiene los próximos partidos en el calendario con hora de inicio y lugar, y enlaza las crónicas de cada partido del Lompoc News desk conforme salen.",
    },
  },
  {
    slug: "rentals",
    query: "property management rentals",
    aliases: ["rent", "rentals", "rental", "for rent", "houses for rent", "homes for rent", "apartments", "apartment", "apartments for rent", "property management", "property manager", "renta", "casas en renta", "departamentos", "apartamentos"],
    kind: "businesses",
    include: [
      "american-stages-realty-management-inc",
      "plus-property-management-lompoc",
      "twin-oaks-real-estate-management",
      "california-west",
      "wiser-property-management-and-sales",
      "ebberts-heritage-real-estate",
      "hinkens-group",
    ],
    exclusive: true,
    category: "real-estate",
    title: { en: "Rentals in Lompoc", es: "Rentas en Lompoc" },
    intro: {
      en: "Most houses and apartments for rent in Lompoc are leased through local property management offices, and what is open changes week to week. These are the offices that handle rentals in Lompoc and Vandenberg Village. Call them or check their websites for what is available right now.",
      es: "La mayoría de las casas y departamentos en renta en Lompoc se rentan a través de oficinas locales de administración de propiedades, y lo disponible cambia cada semana. Estas son las oficinas que manejan rentas en Lompoc y Vandenberg Village. Llámalas o revisa sus sitios web para ver qué hay disponible ahora mismo.",
    },
  },
  {
    slug: "mortgage",
    query: "mortgage home loans",
    aliases: ["mortgage", "mortgages", "home loan", "home loans", "mortgage broker", "lender", "lenders", "refinance", "hipoteca", "préstamo", "préstamos", "prestamo para casa"],
    kind: "businesses",
    include: ["john-maida-real-estate-loans", "pacific-premier-bank-lompoc", "wells-fargo-lompoc"],
    exclusive: true,
    category: "real-estate",
    title: { en: "Mortgages and Home Loans in Lompoc", es: "Hipotecas y préstamos para casa en Lompoc" },
    intro: {
      en: "Buying in Lompoc usually starts with a pre-approval. These are the local offices in town that handle home loans: a longtime Lompoc mortgage broker and the bank branches that write mortgages. Talk to more than one before you choose.",
      es: "Comprar en Lompoc normalmente empieza con una pre-aprobación. Estas son las oficinas locales que manejan préstamos para casa: un corredor hipotecario de muchos años en Lompoc y las sucursales bancarias que otorgan hipotecas. Habla con más de una antes de decidir.",
    },
  },
  // Oct 17 2026 SEO batch: Search Console showed these searches landing on generic
  // category pages at positions 20–40. Each gets its own page, members first.
  {
    slug: "restaurants",
    query: "restaurant",
    aliases: ["restaurants", "where to eat", "food", "lompoc food", "best restaurants", "restaurantes", "dónde comer", "donde comer"],
    kind: "businesses",
    category: "food-drink",
    include: ["eddies-grill", "toro-loco", "taqueria-don-tacho", "eye-on-i", "sweet-baking-co", "hangar-7-social-house"],
    exclude: ["hilton-garden-inn-lompoc", "motel-6-lompoc-ca", "star-motel", "mission-plaza-shopping-center", "central-plaza", "civilization-wine-company"],
    noun: { en: "restaurants", es: "restaurantes" },
    title: { en: "Where to Eat in Lompoc", es: "Dónde comer en Lompoc" },
    intro: {
      en: "Lompoc eats well for a small town: family taquerías, burger grills, sushi, Thai, Hawaiian plates, Italian, bakeries and Sunday-brunch spots, most of them run by people who live here. Below are the restaurants in town, with members first, plus hours, phone numbers and this week's deals.",
      es: "Lompoc come bien para ser un pueblo chico: taquerías familiares, hamburgueserías, sushi, comida tailandesa, platos hawaianos, italiana, panaderías y lugares para el brunch del domingo, la mayoría atendidos por gente de aquí. Abajo están los restaurantes del pueblo, primero los miembros, con horarios, teléfonos y las ofertas de la semana.",
    },
  },
  {
    slug: "tires-and-oil-change",
    query: "tire",
    aliases: ["tires", "tire shop", "tire shops", "oil change", "oil changes", "brakes", "llantas", "llantera", "cambio de aceite"],
    kind: "businesses",
    category: "auto",
    include: ["in-out-tires-lpc", "automotive-service-center-of-lompoc", "garcia-s-auto-repair-smog"],
    exclude: ["805-bees-knees-the-garden-shoppe", "brewer-clifton-winery", "jeffrey-a-warren-dds-jared-d-mccune-dds", "melville-winery", "montemar-wines", "jeffrey-s-mobile-detailing"],
    noun: { en: "tire and oil change shops", es: "llanteras y talleres de cambio de aceite" },
    title: { en: "Oil Change & Tires in Lompoc", es: "Cambio de aceite y llantas en Lompoc" },
    intro: {
      en: "New tires, a flat fixed before work, brakes, or a quick oil change: these are the shops in Lompoc that do it, from local family tire shops to the national chains on Ocean Avenue. Members are listed first, with phone numbers and hours so you can call ahead.",
      es: "Llantas nuevas, una ponchadura antes del trabajo, frenos o un cambio de aceite rápido: estos son los talleres de Lompoc que lo hacen, desde llanteras familiares hasta las cadenas nacionales de la Ocean Avenue. Los miembros aparecen primero, con teléfonos y horarios para llamar antes.",
    },
  },
  {
    slug: "grocery",
    query: "grocery",
    aliases: ["groceries", "grocery store", "grocery stores", "supermarket", "market", "markets", "mercado", "supermercado", "tienda de abarrotes"],
    kind: "businesses",
    category: "retail",
    exclude: ["cvs-lompoc", "albertsons-pharmacy", "family-market-liquor-grocery"],
    noun: { en: "grocery stores and markets", es: "supermercados y mercados" },
    title: { en: "Grocery Stores in Lompoc: Hours Today", es: "Supermercados en Lompoc: horario de hoy" },
    intro: {
      en: "Lompoc has the big supermarkets and a good run of local markets: Mexican carnicerías, an international market, a Vandenberg Village market and corner delis. Here they all are, with hours, so you know who is open early and late.",
      es: "Lompoc tiene los supermercados grandes y muy buenos mercados locales: carnicerías mexicanas, un mercado internacional, el mercado de Vandenberg Village y tienditas con deli. Aquí están todos, con horarios para saber quién abre temprano y quién cierra tarde.",
    },
  },
  {
    slug: "burgers",
    query: "burger",
    aliases: ["burgers", "hamburger", "hamburgers", "hamburguesa", "hamburguesas"],
    kind: "businesses",
    category: "food-drink",
    include: ["eddies-grill"],
    exclude: ["hoptions-taproom", "johnny-s-bar-grill"],
    noun: { en: "burger spots", es: "lugares de hamburguesas" },
    title: { en: "Burger Spots in Lompoc, Hours & Deals", es: "Hamburguesas en Lompoc: horarios y ofertas" },
    intro: {
      en: "From a local grill with a loyal lunch crowd to the drive-throughs on H Street, these are the places in Lompoc that make a burger. Members come first, with hours and current deals.",
      es: "Desde un grill local con clientela fiel a la hora de la comida hasta los autoservicios de la calle H, estos son los lugares de Lompoc que preparan hamburguesas. Primero los miembros, con horarios y ofertas actuales.",
    },
  },
  {
    slug: "shopping",
    query: "boutique",
    aliases: ["shops", "shopping", "stores", "lompoc stores", "thrift", "thrift store", "thrift stores", "gift shop", "tiendas", "compras", "segunda mano"],
    kind: "businesses",
    category: "retail",
    include: [
      "the-garden-shoppe", "vargas-jewelers-trophies-awards", "lompoc-valley-florist",
      "deasees-boutique", "la-cherry-moda", "jupiter-s-spark-collection", "bella-florist-gifts",
      "vandenberg-thrift-shop", "reviving-hope-thrift-and-refurbishing", "goodwill-retail-store-donation-center",
      "lompoc-ace-hardware", "big-5-lompoc", "ross-dress-lompoc", "marshalls",
    ],
    exclusive: true,
    noun: { en: "shops", es: "tiendas" },
    title: { en: "Shops in Lompoc", es: "Tiendas en Lompoc" },
    intro: {
      en: "Shopping in Lompoc means local first: a garden shop, a family jeweler, florists, boutiques and thrift stores, plus the everyday stores for the rest. Local members are listed first, each with hours, phone and directions.",
      es: "Comprar en Lompoc es primero lo local: una tienda de jardín, una joyería familiar, florerías, boutiques y tiendas de segunda mano, además de las tiendas de todos los días para lo demás. Los miembros locales aparecen primero, cada uno con horario, teléfono y cómo llegar.",
    },
  },
  // Routes — the page behind each Route video. Stops in the order the video drives them.
  {
    slug: "taco-tuesday-route",
    query: "taco tuesday",
    aliases: ["taco tuesday lompoc", "taco route", "taco tuesday route", "ruta del taco"],
    kind: "businesses",
    category: "food-drink",
    include: ["mr-taco-lompoc", "taqueria-la-mision", "toro-loco", "tacos-el-tizon-1", "taqueria-don-tacho", "tacos-y-mariscos-el-culichi"],
    exclusive: true,
    route: {
      stops: ["mr-taco-lompoc", "taqueria-la-mision", "toro-loco", "tacos-el-tizon-1", "taqueria-don-tacho", "tacos-y-mariscos-el-culichi"],
      question: { en: "Which stop is yours?", es: "¿Cuál es tu parada?" },
    },
    title: { en: "Taco Tuesday Route in Lompoc", es: "La Ruta del Taco Tuesday en Lompoc" },
    intro: {
      en: "Six taquerías, one route, from Vandenberg Village down H Street to West Laurel: the Taco Tuesday Route we drove on the map on November 10, 2026. Each stop below shows today's hours straight from its listing, so you know who is open before you go.",
      es: "Seis taquerías, una ruta, desde Vandenberg Village por la calle H hasta West Laurel: la Ruta del Taco Tuesday que recorrimos en el mapa el 10 de noviembre de 2026. Cada parada muestra el horario de hoy directo de su página, para que sepas quién está abierto antes de salir.",
    },
    noun: { en: "taquerías", es: "taquerías" },
  },
  {
    slug: "pan-dulce-route",
    query: "pan dulce",
    aliases: ["pan dulce lompoc", "pan dulce route", "conchas", "concha", "ruta del pan dulce", "bakery route", "donuts and coffee"],
    kind: "businesses",
    category: "food-drink",
    include: ["panaderia-don-tacho", "sweet-baking-co", "panader-a-la-victoria", "lompoc-donuts", "foster-s-family-donuts", "south-side-coffee-co"],
    exclusive: true,
    route: {
      stops: ["panaderia-don-tacho", "sweet-baking-co", "panader-a-la-victoria", "lompoc-donuts", "foster-s-family-donuts", "south-side-coffee-co"],
      question: { en: "Concha or donut?", es: "¿Concha o dona?" },
    },
    title: { en: "Pan Dulce & Coffee Route in Lompoc", es: "Ruta del Pan Dulce y Café en Lompoc" },
    intro: {
      en: "A Saturday-morning route down H Street: two panaderías with conchas out of the oven before sunrise, two family donut shops that have been frying since 1988 and 1998, a small-batch cupcake shop, and a downtown café to finish. Today's hours are shown on every stop.",
      es: "Una ruta de sábado por la mañana por la calle H: dos panaderías con conchas saliendo del horno antes del amanecer, dos donerías familiares que fríen desde 1988 y 1998, una pastelería de cupcakes en lotes pequeños y un café en el centro para terminar. Cada parada muestra el horario de hoy.",
    },
    noun: { en: "bakeries and cafés", es: "panaderías y cafés" },
  },
  {
    slug: "weekend-dinner-route",
    query: "weekend dinner",
    aliases: ["dinner lompoc", "dinner route", "friday dinner", "friday dinner route", "saturday dinner", "weekend dinner route", "where to eat dinner lompoc", "ruta de la cena"],
    kind: "businesses",
    category: "food-drink",
    include: ["eddies-grill", "valle-eatery-bar", "taqueria-don-tacho", "dong-hae-sushi", "glazes-smokehouse-bbq", "eye-on-i", "hangar-7-social-house", "la-botte-italian-restaurant"],
    exclusive: true,
    route: {
      stops: ["eddies-grill", "valle-eatery-bar", "taqueria-don-tacho", "dong-hae-sushi", "glazes-smokehouse-bbq", "eye-on-i", "hangar-7-social-house", "la-botte-italian-restaurant"],
      question: { en: "Where are you eating tonight?", es: "¿Dónde vas a cenar hoy?" },
    },
    title: { en: "Weekend Dinner Route in Lompoc", es: "Ruta de la Cena del Fin de Semana en Lompoc" },
    intro: {
      en: "Eight dinners, eight kitchens, one drive down H Street: burgers, a new-American eatery, tacos, sushi, smoked BBQ at Solvang Brewing Co., Eye on I, Hangar 7 Social House and Italian. Each stop below shows today's hours straight from its listing, so you know who is open before you go.",
      es: "Ocho cenas, ocho cocinas, un recorrido por la calle H: hamburguesas, un eatery de cocina americana, tacos, sushi, barbacoa ahumada en Solvang Brewing Co., Eye on I, Hangar 7 Social House y comida italiana. Cada parada muestra el horario de hoy directo de su página, para que sepas quién está abierto antes de salir.",
    },
    noun: { en: "restaurants", es: "restaurantes" },
  },
  {
    slug: "weekend-shopping-route",
    query: "weekend shopping",
    aliases: ["shopping route", "weekend shopping route", "christmas shopping lompoc", "holiday shopping lompoc", "gift shops lompoc", "where to shop lompoc", "ruta de compras"],
    kind: "businesses",
    category: "retail",
    include: ["vargas-jewelers-trophies-awards", "sweet-baking-co", "rdl-clothing", "the-garden-shoppe", "central-coast-collectibles", "jupiter-s-spark-collection"],
    exclusive: true,
    route: {
      stops: ["vargas-jewelers-trophies-awards", "sweet-baking-co", "rdl-clothing", "the-garden-shoppe", "central-coast-collectibles", "jupiter-s-spark-collection"],
      question: { en: "Where are you shopping this weekend?", es: "¿Dónde vas de compras este fin de semana?" },
    },
    title: { en: "Weekend Shopping Route in Lompoc", es: "Ruta de Compras del Fin de Semana en Lompoc" },
    intro: {
      en: "Six local shops on one walkable stretch of H Street and Ocean Avenue: fine jewelry, cookies and cupcakes, custom streetwear, local makers and antiques, trading cards and games, and vintage clothing. Each stop below shows today's hours straight from its listing, so you know who is open before you head out.",
      es: "Seis tiendas locales en un tramo caminable de la calle H y la avenida Ocean: joyería fina, galletas y cupcakes, ropa urbana personalizada, artesanos locales y antigüedades, cartas coleccionables y juegos, y ropa vintage. Cada parada muestra el horario de hoy directo de su página, para que sepas quién está abierto antes de salir.",
    },
    noun: { en: "shops", es: "tiendas" },
  },
]

export function findTermBySlug(slug: string): FindTerm | undefined {
  return FIND_TERMS.find((t) => t.slug === slug)
}

/** Match a raw search query to a curated page (slug, query, or alias — case/whitespace-blind). */
export function findTermForQuery(q: string | null | undefined): FindTerm | undefined {
  const n = (q ?? "").toLowerCase().replace(/\s+/g, " ").trim()
  if (n.length < 2) return undefined
  return FIND_TERMS.find(
    (t) => t.slug === n || t.query === n || t.aliases.includes(n) || t.slug.replace(/-/g, " ") === n
  )
}

/**
 * Words that go straight to a hub instead of a results page (Sep 26 2026: every
 * "football" search hit "0 results" above a small banner; "houses for sale"
 * found nothing while /homes lists them). Football rides its word page's aliases;
 * homes words are listed here because /homes has no word page.
 */
const HOMES_FOR_SALE_WORDS = ["houses for sale", "homes for sale", "house for sale", "home for sale", "houses fof sals", "houses", "homes", "buy a house", "casas en venta", "casa en venta", "casas"]

export function hubForQuery(q: string | null | undefined): string | undefined {
  const n = (q ?? "").toLowerCase().replace(/\s+/g, " ").trim()
  if (!n) return undefined
  if (findTermForQuery(n)?.slug === "football") return "/football"
  if (HOMES_FOR_SALE_WORDS.includes(n)) return "/homes?tab=sale"
  return undefined
}


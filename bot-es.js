/* PerformCore helper, Spanish version. Same rules as bot.js: a small rule-based bot,
   no network calls, hand-written Latin American Spanish (informal "tu").
   The only dollar prices it quotes are full windshield tint. Windshield answers never
   cite tint rules. Works in the browser and in Node (for tests).
   Internal labels that go to the team (service, topics, intake details) stay in English. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.PCBotES = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var PHONE = "(239) 296-9853";
  var EMAIL = "hello@performcoregroup.com";

  var KB = {
    about: "PerformCore instala película para ventanas en **casas, edificios comerciales y vehículos** en Naples y en los **condados de Collier y Lee**.\nLa película ayuda con el calor, el reflejo, la decoloración por los rayos UV y la privacidad, y no tienes que cambiar ni una sola ventana.",
    res: "Sí, lo residencial es una de nuestras tres divisiones: casas y construcción nueva, para dueños de casa, constructores y asociaciones de propietarios (HOA).\nMedimos en el lugar y cobramos **por pie cuadrado, según la película que elijas**. Incluso puedes combinar películas cuarto por cuarto si tiene sentido.",
    com: "Claro. Oficinas, gimnasios y plazas, además de vitrinas de negocios. Programamos el trabajo según el horario de tu negocio, y la cotización lista cada ventana antes de empezar.",
    mar: "Sí, también hacemos trabajo marino: **parabrisas y vidrios de cabina de botes**. Te damos una cotización exacta por escrito, gratis, para tu bote.",
    builder: "Trabajamos con contratistas generales, constructores, administradores de propiedades y HOAs en los condados de Collier y Lee. La película se instala según tu calendario, con precio por pie cuadrado y **una sola persona de contacto para todo el trabajo**.",
    heat: "Sí. Los cuartos que se calientan en la tarde se mantienen más frescos y el aire acondicionado trabaja menos. También reduce el reflejo y frena la decoloración. El ahorro depende del vidrio, así que medimos antes de prometer una cifra.",
    heatAuto: "Sí. Nuestra película automotriz bloquea los rayos UV, reduce el reflejo y mantiene el interior más fresco, algo que importa mucho con el sol de Florida.",
    glare: "La película reduce el reflejo, así que las pantallas y los televisores se ven bien incluso a las 4 p. m., cuando el sol pega en el vidrio. En un carro quita la necesidad de entrecerrar los ojos al manejar.",
    uv: "La película bloquea los rayos UV, así que los pisos, los muebles y el arte conservan su color por más tiempo. Es una de las cuatro razones principales para polarizar: calor, reflejo, decoloración por UV y privacidad.",
    privacy: "Tenemos **películas de privacidad para el día**, para vidrios que dan a la calle y vitrinas de negocios. Prefiero no prometer de más sobre la privacidad de noche; dinos qué quieres ocultar y elegimos la película correcta en la cotización.",
    security: "Puedes preguntarnos por la seguridad y la protección contra vidrios rotos; es una de las opciones en nuestro formulario de cotización. No tengo a la mano las especificaciones ni las clasificaciones de la película, así que no voy a prometer detalles. El equipo puede explicarte lo que es posible para tus vidrios.",
    process: "Empezamos con una visita y medición, y luego te damos una cotización por escrito antes de poner nada de película. Después de la instalación hacemos una revisión final contigo.",
    removal: "Sí, quitar polarizado viejo es uno de los trabajos que hacemos en vehículos. El polarizado con burbujas, que se está despegando o que se puso morado se puede quitar y reemplazar. Dinos el vehículo y te cotizamos.",
    contact: "Llama al **" + PHONE + "** o escribe a " + EMAIL + ".",
    guarantee: "Nuestra promesa: el polarizado de ventanas más completo de Naples, garantizado, o lo rehacemos gratis."
  };

  var WS_CONFIRM = "El precio final se confirma cuando pides tu cotización. Usa el formulario de cotización gratis y lo dejamos fijo.";
  var WS_UNLISTED = "El equipo te enviará una cotización. Usa el formulario de cotización gratis y nosotros nos encargamos.";

  // ---------- Helpers ----------
  function norm(s) {
    return " " + String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[\u2019']/g, "'").replace(/[^a-z0-9%$'\/.\- ]+/g, " ").replace(/\s+/g, " ").trim() + " ";
  }

  var SVC = {
    auto: /\b(carro|carros|coche|coches|auto|autos|automovil|automoviles|camioneta|camionetas|troca|trocas|troque|troques|pickup|pickups|camion|suv|suvs|vehiculo|vehiculos|sedan|coupe|van|minivan|jeep|tesla|parabrisas|puertas delanteras|ventanas delanteras|toyota|ford|chevy|chevrolet|honda|bmw|mercedes|audi|lexus|dodge|ram|f-?150|mustang|corvette|camaro|moto|motocicleta|manejar|manejo|tablero)\b/,
    res: /\b(casa|casas|hogar|residencial|residencias?|condominio|condominios|condo|condos|apartamento|apartamentos|depto|villa|lanai|patio|puerta corrediza|puertas corredizas|puerta de vidrio|recamara|cuarto|cuartos|sala|cocina|mis ventanas|construccion nueva|piscina|alberca|garaje)\b/,
    mar: /\b(bote|botes|barco|barcos|yate|yates|lancha|lanchas|marino|marina|embarcacion|pontoon|velero)\b/,
    com: /\b(oficina|oficinas|comercial|comerciales|tienda|negocio|negocios|restaurante|gimnasio|plaza|local|inquilino|inquilinos|edificio|edificios|salon|clinica|bodega|almacen|administrador de propiedades)\b/
  };
  function svcOf(t) {
    var hit = [];
    ["mar", "auto", "res", "com"].forEach(function (k) { if (SVC[k].test(t)) hit.push(k); });
    return hit.length === 1 ? hit[0] : (hit[0] || null);
  }

  var LEE = ["cape coral", "fort myers", "ft myers", "ft. myers", "bonita springs", "bonita", "estero", "sanibel", "captiva", "lehigh acres", "lehigh", "san carlos park", "fort myers beach", "pine island", "north fort myers", "matlacha", "condado de lee", "lee county"];
  var COLLIER = ["naples", "marco island", "marco", "golden gate", "immokalee", "ave maria", "everglades city", "isles of capri", "vineyards", "pelican bay", "condado de collier", "collier county", "collier", "port royal", "olde naples", "north naples", "east naples", "orangetree", "orange tree"];
  var OUTSIDE = ["miami", "tampa", "orlando", "sarasota", "charlotte county", "port charlotte", "punta gorda", "fort lauderdale", "ft lauderdale", "west palm", "palm beach", "jacksonville", "key west", "los cayos", "cayos", "broward", "dade", "hendry", "labelle", "clewiston", "venice", "st pete", "st. pete", "atlanta", "georgia", "texas", "nueva york", "new york"];

  function findPlace(t) {
    function f(list) { for (var i = 0; i < list.length; i++) { if (t.indexOf(" " + list[i] + " ") >= 0 || t.indexOf(" " + list[i] + "?") >= 0) return list[i]; } return null; }
    var p;
    if ((p = f(OUTSIDE))) return { kind: "out", name: p };
    if ((p = f(LEE))) return { kind: "lee", name: p };
    if ((p = f(COLLIER))) return { kind: "collier", name: p };
    return null;
  }
  function cap(s) { return s.replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); }).replace(/\bFt\b\.?/, "Fort"); }

  function areaAnswer(t) {
    var p = findPlace(t);
    if (p && p.kind === "lee") return "¡Sí! " + cap(p.name) + (/lee/.test(p.name) ? "" : " está en el condado de Lee") + ", y atendemos los **condados de Collier y Lee** desde nuestra base en Naples.";
    if (p && p.kind === "collier") return "¡Sí! " + cap(p.name) + (/collier/.test(p.name) ? "" : " está en el condado de Collier") + ", y atendemos los **condados de Collier y Lee** desde nuestra base en Naples.";
    if (p && p.kind === "out") return "Cubrimos los **condados de Collier y Lee** (Naples, Fort Myers, Cape Coral y alrededores). " + cap(p.name) + " parece quedar fuera de esa zona, así que no puedo prometerlo. Llama al " + PHONE + " y pregúntale al equipo; ellos te lo confirman.";
    return "Atendemos los **condados de Collier y Lee**, con base en Naples, FL. Dime en qué ciudad estás y te digo si llegamos.";
  }

  // Florida tint law. General information, only when someone asks about it directly.
  var LAW_BASE = "Las ventanas laterales delanteras tienen que dejar pasar al menos el 28% de la luz. Las traseras y el vidrio de atrás son 15% en carros y 6% en SUVs, camionetas y vans.";
  function lawAnswer(t) {
    var nums = [];
    var m, re = /(\d{1,2})\s*(%|por ciento|porciento|pct)/g;
    while ((m = re.exec(t))) nums.push(parseInt(m[1], 10));
    if (!nums.length) { var m2 = t.match(/\b(5|8|10|15|20|25|28|30|35|40|50|70)\b(?!\d)/); if (m2 && /(polarizado|tinte|oscuro|legal|limo|pelicula|%)/.test(t)) nums.push(parseInt(m2[1], 10)); }
    if (/(multa|ticket|policia|patrulla|inspeccion|etiqueta|sticker|certific)/.test(t) && !nums.length)
      return "Un polarizado demasiado oscuro es una infracción de tránsito sin movimiento, básicamente una multa. ¿Qué manejas?";
    if (/(reflej|espejo|cromad|metal)/.test(t) && !nums.length)
      return "Florida limita la reflectividad a 25% en las ventanas laterales delanteras y a 35% en las traseras. La película que parece espejo no se permite.";
    if (/(medic|exencion|exento)/.test(t))
      return "Florida tiene una exención médica, pero se tramita con el estado, no con nosotros. Por lo demás, es 28% en las ventanas laterales delanteras, 15% atrás en un carro y 6% en una SUV, camioneta o van.";
    if (nums.length) {
      var n = nums[0], lines = [];
      var rear = /(camioneta|troca|troque|suv|van|pickup|minivan|jeep|crossover|tahoe|suburban|explorer|f-?150|highlander)/.test(t) ? "suv" : (/(sedan|coupe|carro|coche|auto|tesla|accord|camry|civic|mustang|corvette|camaro)/.test(t) ? "car" : null);
      if (n >= 28) lines.push("**" + n + "%** cumple los mínimos de Florida en todas las ventanas de cualquier vehículo (las ventanas laterales delanteras requieren al menos 28%).");
      else {
        lines.push("**" + n + "%** es más oscuro de lo que permite Florida en las **ventanas laterales delanteras** (mínimo 28%, con una tolerancia de ±3%).");
        if (rear === "suv") lines.push(n >= 6 ? "En una **SUV, camioneta o van**, " + n + "% está bien en las ventanas laterales traseras y el vidrio de atrás (mínimo 6%)." : "También está por debajo del mínimo de 6% para la parte de atrás de una SUV, camioneta o van.");
        else if (rear === "car") lines.push(n >= 15 ? "En un **carro**, " + n + "% está bien en las ventanas laterales traseras y el vidrio de atrás (mínimo 15%)." : "En un carro también está por debajo del mínimo de 15% para las ventanas traseras y el vidrio de atrás.");
        else lines.push("Detrás del conductor es 15% en carros y 6% en SUVs, camionetas y vans, así que " + n + "% " + (n >= 15 ? "sirve atrás en cualquier vehículo." : n >= 6 ? "sirve atrás en una SUV, camioneta o van, pero no en un carro." : "es demasiado oscuro incluso para atrás."));
      }
      return lines.join(" ");
    }
    return LAW_BASE;
  }

  // Full windshield prices only. These answers never cite tint rules.
  function asksWindshield(t) { return /\b(parabrisas|windshield|windshields|cristal delantero|vidrio delantero|luna delantera|vidrio de adelante)\b/.test(t); }

  function windshieldTier(t) {
    if (/\b(f-?\s?(2[5-9]\d|[3-9]\d\d)|[2-9]500|super duty|trabajo pesado|heavy duty|dually|duallie)\b/.test(t)) return "heavy";
    if (/\b(f-?\s?150|1500|tundra|titan|tamano completo|tamano grande|full size)\b/.test(t)) return "full";
    if (/\b(silverado|sierra|ram)\b/.test(t)) return "truck";
    if (/\b(tacoma|colorado|canyon|ranger|frontier|ridgeline|gladiator|mediana|mediano|pequena|pequeno|compacta|carro|carros|coche|auto|sedan|coupe|suv|crossover|minivan|van|tesla|civic|accord|camry|corolla|mustang|camaro|corvette|wrangler|4runner|rav4|cr-?v|pilot|highlander|explorer|tahoe|suburban|escalade)\b/.test(t)) return "regular";
    if (/\b(camioneta|camionetas|troca|trocas|troque|troques|pickup|pickups|camion)\b/.test(t)) return "truck";
    if (/\b(19|20)\d{2}\b/.test(t) || /\b(toyota|honda|bmw|mercedes|audi|lexus|hyundai|kia|subaru|mazda|volkswagen|porsche|acura|infiniti|volvo)\b/.test(t)) return "regular";
    return "unknown";
  }

  function windshieldCopy(t, label) {
    var strip = /\b(franja|banda|visera|ceja|strip|eyebrow|visor)\b/.test(t) && !/\b(completo|completa|entero|entera|todo|toda|full)\b/.test(t);
    var tier = windshieldTier(t);
    var yours = label ? "tu " + label : "";
    var price;
    if (tier === "heavy") price = yours ? "Un parabrisas completo en " + yours + " cuesta **$200**." : "Un parabrisas completo en una camioneta de trabajo pesado (F-250, 2500 y más grandes) cuesta **$200**.";
    else if (tier === "full") price = yours ? "Un parabrisas completo en " + yours + " cuesta **$175 a $200**, según la camioneta." : "Un parabrisas completo en una camioneta de tamaño completo cuesta **$175 a $200**, según la camioneta.";
    else if (tier === "regular") price = yours ? "Un parabrisas completo en " + yours + " cuesta **$150**." : "Un parabrisas completo en un carro, SUV o camioneta pequeña o mediana cuesta **$150**.";
    else if (tier === "truck") price = "Para camionetas, un parabrisas completo cuesta **$150** en una pequeña o mediana, **$175 a $200** en una de tamaño completo (según la camioneta) y **$200** en una de trabajo pesado (F-250, 2500 y más grandes).";
    else price = "Un parabrisas completo cuesta **$150** en carros, SUVs y camionetas pequeñas o medianas. Las camionetas de tamaño completo cuestan **$175 a $200**, según la camioneta. Las de trabajo pesado (F-250, 2500 y más grandes) cuestan **$200**.";
    if (strip) price += " Ese es el precio del parabrisas completo. No tengo un precio aparte para solo la franja.";
    return price + "\n\n" + WS_CONFIRM;
  }

  // ---------- Intents ----------
  var INTENTS = [
    { id: "greet", w: [[/^ (hola|holaa+|buenas|buenos dias|buen dia|buenas tardes|buenas noches|hey|que tal|saludos|buenas buenas) ?(sean|performcore|a todos)? $/, 6]] },
    { id: "thanks", w: [[/\b(gracias|muchas gracias|mil gracias|genial|perfecto|excelente|buenisimo|chevere|agradezco|estupendo)\b/, 3]] },
    { id: "bye", w: [[/\b(adios|hasta luego|chao|chau|nos vemos|eso es todo|es todo|nada mas|hasta pronto)\b/, 4]] },
    { id: "whoareyou", w: [[/\b(eres|es|sos) (un |una )?(bot|robot|ia|inteligencia artificial|persona|real|humano|humana|maquina|chatgpt)\b/, 6], [/\bquien (eres|es|sos)\b|\bcomo te llamas\b|\btu nombre\b|\bcon quien (hablo|estoy hablando|estoy chateando)\b/, 5], [/\b(hablo|estoy hablando|chateando) con (un |una )?(bot|robot|persona|humano|alguien real)\b/, 6]] },
    { id: "callback", w: [[/\b(llamame|llamenme|llamame de vuelta|que me llamen|alguien me llame|escribeme|mandame un mensaje|contactame|me contacten|agendar|agenda|cita|programar|reservar|apartar|pasen a|vengan a|visita|que vengan|vengan a medir|estimado gratis|quiero (tintar|polarizar|agendar|una cotizacion|cotizar|una cita)|me gustaria (tintar|polarizar|agendar|cotizar)|vamos a hacerlo|empezar|comenzar)\b/, 4]] },
    { id: "contact", w: [[/\b(numero de telefono|tu numero|su numero|correo|correo electronico|email|como los contacto|como me comunico|como los llamo|donde estan|donde queda|donde estan ubicados|direccion|ubicacion|pasar por|visitarlos|showroom|local)\b/, 5]] },
    { id: "price", w: [[/\b(cuanto|precio|precios|cuesta|cuestan|costo|costos|cotizacion|cotizar|cotizaciones|presupuesto|tarifa|tarifas|cobran|barato|economico|caro|por pie cuadrado|pie cuadrado|aproximado|desde cuanto)\b|\$/, 5], [/\b(cual es el|cual es la) (precio|costo|tarifa)\b/, 3]] },
    { id: "law", w: [[/\b(legal|ilegal|ley|leyes|multa|multas|ticket|policia|patrulla|inspeccion|permitido|florida|vlt|limo|que tan oscuro|muy oscuro|mas oscuro|exencion|reflejante|espejo|%|por ciento|porciento)\b|%/, 5], [/\b(que|cual) (tono|porcentaje|polarizado|nivel)\b/, 3]] },
    { id: "heat", w: [[/\b(calor|fresco|fresca|enfriar|enfria|refrescar|aire acondicionado|aire|energia|factura de luz|recibo de luz|luz electrica|sol|soleado|caliente|temperatura|infrarrojo|sudar)\b/, 4], [/\b(de verdad|realmente) (funciona|ayuda|enfria)\b|\bvale la pena\b|\bfunciona\b/, 3]] },
    { id: "glare", w: [[/\b(reflejo|reflejos|deslumbra\w*|encandil\w*|brillo|brilla|pantalla|pantallas|tv|television|televisor|entrecerrar)\b/, 5]] },
    { id: "uv", w: [[/\b(uv|rayos|desvanec\w*|decolor\w*|destine|destenir|se destine|dano del sol|muebles|pisos?|piso de madera|arte|cuadros?|alfombra|alfombras|piel|cancer|blanque\w*)\b/, 5]] },
    { id: "privacy", w: [[/\b(privacidad|privado|que no vean|que no me vean|ver adentro|ver hacia adentro|vecinos|mirones|esmerilado|espejo unidireccional|ver a traves)\b/, 5]] },
    { id: "security", w: [[/\b(seguridad|antirrobo|robo|robos|ladron\w*|huracan\w*|impacto|tormenta|inastillable|vidrio roto|rotura|romper|balas?|crimen|intruso)\b/, 5]] },
    { id: "removal", w: [[/\b(quitar|quitarlo|remover|remocion|retirar|despegar|despegando|despegado|burbujas?|ampollas?|morado|polarizado viejo|tinte viejo|cambiar el polarizado|reemplazar el polarizado|rehacer|volver a polarizar)\b/, 5]] },
    { id: "process", w: [[/\b(como funciona|como es el proceso|como trabajan|proceso|pasos|que pasa|como se hace|instalacion|instalan|instalar|instalado|revision final|visita|medir|medicion|curado|cuidado|cuidados|limpieza|limpiar|que esperar)\b/, 4]] },
    { id: "timing", w: [[/\b(cuanto (tarda|tardan|demora|demoran|tiempo|se tarda|se demora))\b/, 7], [/\b(cuanto tarda|cuanto demora|cuanto tiempo|cuanto se tarda|que tan rapido|cuando pueden|cuando puedes|disponibilidad|disponible|mismo dia|hoy|manana|esta semana|proxima semana|la semana que viene|urgente|lo antes posible|rapido|todo el dia|tiempo de espera)\b/, 4]] },
    { id: "area", w: [[/\b(zona|zonas|area|areas|atienden|atiende|sirven|cubren|cobertura|llegan a|vienen a|van a|trabajan en|ubicados|condado|condados|collier|lee|cerca de mi|cape coral|fort myers|ft\.? myers|bonita|naples|marco|estero|sanibel|lehigh|immokalee|miami|tampa|orlando|sarasota)\b/, 4]] },
    { id: "warranty", w: [[/\b(garantia|garantias|garantizado|garantizan|garantizada|de por vida|cubierto|cobertura de garantia)\b/, 6]] },
    { id: "brands", w: [[/\b(marca|marcas|xpel|llumar|3m|suntek|ceramica|ceramico|carbono|tipo de pelicula|tipos de pelicula|que pelicula|cual pelicula|calidad|nano|hibrida|metalizada|madico|huper|tonos disponibles|que tonos|cuales tonos)\b/, 5]] },
    { id: "hours", w: [[/\b(horario|horarios|abierto|abiertos|abren|abre|cierran|cerrado|fin de semana|domingo|sabado|lunes|viernes|a que hora)\b/, 4]] },
    { id: "payment", w: [[/\b(pago|pagos|pagar|deposito|financiamiento|financiar|efectivo|tarjeta|zelle|venmo|seguro|cheque|factura)\b/, 5]] },
    { id: "builder", w: [[/\b(constructor|constructores|contratista|contratistas|desarrollador|desarrolladores|construccion nueva|administrador de propiedades|administradores de propiedades|hoa|hoas|multifamiliar|comunidad)\b/, 5]] },
    { id: "services", w: [[/\b(que hacen|que ofrecen|que instalan|que venden|servicios|que servicios|que pueden hacer|que es performcore|quienes son|sobre ustedes|que tipo de|que tipos de|a que se dedican)\b/, 4]] },
    { id: "yes", w: [[/^ (si|sii+|sip|claro|ok|okay|dale|por favor|perfecto|de acuerdo|adelante|esta bien|vamos|correcto|seguro|ya|por supuesto|claro que si|si por favor|si claro|hagamoslo|hagamolo|va|sale|bueno) ?(por favor|gracias)? $/, 6]] },
    { id: "no", w: [[/^ (no|nop|nel|no me interesa|no quiero|no gracias|ahora no|todavia no|mas tarde|despues|luego|olvidalo|cancelar|nada|ninguno|ninguna|paso) ?(gracias)? $/, 6]] }
  ];

  function scores(t) {
    var out = [];
    INTENTS.forEach(function (it) {
      var s = 0;
      it.w.forEach(function (p) { if (p[0].test(t)) s += p[1]; });
      if (s > 0) out.push({ id: it.id, s: s });
    });
    out.sort(function (a, b) { return b.s - a.s; });
    return out;
  }

  function extractPhone(raw) {
    var digits = String(raw || "").replace(/\D/g, "");
    if (digits.length === 11 && digits[0] === "1") digits = digits.slice(1);
    if (digits.length !== 10) return null;
    return "(" + digits.slice(0, 3) + ") " + digits.slice(3, 6) + "-" + digits.slice(6);
  }
  function titleCase(s) { return s.replace(/(^|[\s'\-])(\S)/g, function (m, a, b) { return a + b.toUpperCase(); }); }
  function extractName(raw) {
    var s = String(raw || "").replace(/[\d()+\-.]{7,}/g, " ").replace(/\s+/g, " ").trim();
    s = s.replace(/^(hola|buenas|buenos dias|buenas tardes|buenas noches)[, ]+/i, "")
      .replace(/^(me llamo|mi nombre es|mi nombre|el nombre es|soy|yo soy|habla|aqui|llamame|puedes llamarme|me dicen|es|a nombre de)\s+/i, "");
    s = s.replace(/[,.!?]+$/g, "").replace(/\b(y|mi (numero|telefono|cel|celular) es|telefono|numero|celular)\b.*$/i, "").trim();
    if (!s || s.length > 40 || /\?/.test(s)) return null;
    if (s.split(" ").length > 4) return null;
    if (!/^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ.'\- ]*$/.test(s)) return null;
    return titleCase(s.toLowerCase());
  }

  function pageConfig() {
    return typeof globalThis !== "undefined" ? globalThis : (typeof window !== "undefined" ? window : {});
  }
  function personaName() {
    var n = pageConfig().PC_CHAT && pageConfig().PC_CHAT.name;
    n = n && String(n).trim();
    return n || "Sean";
  }
  function greetParts() {
    return ["¡Hola! Soy " + personaName() + ".", "¿Qué te gustaría polarizar?"];
  }
  function bubbles(parts, quick) {
    var list = [];
    for (var i = 0; i < parts.length; i++) if (parts[i] && String(parts[i]).trim()) list.push(String(parts[i]).trim());
    return { text: list.join("\n\n"), messages: list, quick: quick || [] };
  }

  var CHIP_QUOTE = "Sí, quiero mi cotización";
  var CHIP_QUOTE2 = "Quiero mi cotización exacta";

  // ---------- The bot ----------
  function create() {
    var ctx = {
      svc: null, awaiting: null, topics: [], vehicle: null, job: null,
      lead: null, offered: false, leadsSaved: 0
    };

    // Labels below go to the team, so they stay in English.
    function interest() {
      var base = ctx.svc === "auto" ? "Automotive" : ctx.svc === "res" ? "Residential" : ctx.svc === "com" ? "Commercial" : ctx.svc === "mar" ? "Marine" : "General";
      var extra = [];
      if (ctx.vehicle) extra.push(ctx.vehicle);
      if (ctx.job) extra.push(ctx.job);
      return base + (extra.length ? " (" + extra.join(", ") + ")" : "") + " quote request";
    }
    function topicNote() { return ctx.topics.slice(-6).join(", "); }
    function touch(topic) { if (ctx.topics.indexOf(topic) < 0) ctx.topics.push(topic); }

    function startLead(prefix) {
      ctx.lead = { step: "name" };
      ctx.awaiting = null;
      ctx.offered = false;
      return bubbles(prefix ? [prefix, "¿Cómo te llamas?"] : ["¿Cómo te llamas?"], []);
    }
    function offerLead(text, quick) {
      ctx.offered = true;
      return { text: text, messages: [text], quick: quick || [] };
    }
    function defer(topicLabel) {
      return bubbles(["No tengo " + topicLabel + " a la mano, así que no voy a adivinar.", "Sean te lo puede explicar en la cotización."], []);
    }

    function extractYmm(raw) {
      raw = String(raw || "");
      var m = raw.match(/\b((?:19|20)\d{2})\s+([A-Za-zÀ-ÿ][\w.'\-À-ÿ]*(?:\s+[A-Za-zÀ-ÿ0-9][\w.'\-À-ÿ]*){0,4})/);
      if (m) {
        var rest = m[2].replace(/\b(y|con|que|tiene|tenia|viejo|el|la|polarizado|tinte|parabrisas|por favor|pero)\b.*$/i, "").replace(/[.!?,]+$/, "").trim();
        if (rest && rest.length >= 2) return (m[1] + " " + rest).slice(0, 80);
      }
      // "Toyota Tundra 2022"
      var m2 = raw.match(/([A-Za-zÀ-ÿ][\w.'\-À-ÿ]*(?:\s+[A-Za-zÀ-ÿ0-9][\w.'\-À-ÿ]*){0,3})\s+((?:19|20)\d{2})\b/);
      if (m2) {
        var pre = m2[1].replace(/^.*\b(de|del|en|para|mi|su|tu|un|una|el|la|es|tengo|manejo|maneja)\s+/i, "").trim();
        if (pre && pre.length >= 2) return (pre + " " + m2[2]).slice(0, 80);
      }
      return null;
    }
    function remember(raw, t) {
      var found = [
        [/\bf-?\s?450\b/i, "F-450"], [/\bf-?\s?350\b/i, "F-350"], [/\bf-?\s?250\b/i, "F-250"], [/\bf-?\s?150\b/i, "F-150"],
        [/\b2500\b/i, "2500"], [/\b1500\b/i, "1500"], [/\btacoma\b/i, "Tacoma"], [/\bcivic\b/i, "Civic"],
        [/\bsedan\b/i, "sedán"], [/\bsuv\b/i, "SUV"], [/\btesla\b/i, "Tesla"]
      ];
      for (var i = 0; i < found.length; i++) { if (found[i][0].test(raw) || found[i][0].test(t)) { ctx.vehicle = found[i][1]; break; } }
      if (/\bpuertas delanteras\b|\bventanas delanteras\b/.test(t)) ctx.job = "front doors";
      else if (asksWindshield(t)) ctx.job = (/\b(franja|banda|visera|ceja|strip|eyebrow|visor)\b/.test(t) && !/\b(completo|completa|entero|entera|todo|toda|full)\b/.test(t)) ? "windshield strip" : "full windshield";
      else if (/\b(todo el carro|todo el vehiculo|vehiculo completo|carro completo|todas las ventanas|todos los vidrios)\b/.test(t)) ctx.job = "full vehicle";
      var y = extractYmm(raw);
      if (y) { ctx.ymm = y; ctx.vehicle = y; }
      var known = explicitExisting(t);
      if (known) ctx.existingTint = known;
    }
    function explicitExisting(t) {
      if (/\b(sin polarizado|sin tinte|no tiene polarizado|no tiene tinte|no esta polarizado|no esta tintado|no tiene nada|nunca ha tenido|nunca lo han polarizado|vidrio limpio|vidrios limpios|de fabrica|original|sin nada)\b/.test(t)) return "no";
      if (/\b(polarizado viejo|tinte viejo|ya tiene polarizado|ya tiene tinte|tiene polarizado|tiene tinte|ya esta polarizado|esta polarizado|esta tintado|ya esta tintado|ya viene polarizado|trae polarizado|trae tinte|polarizado actual)\b/.test(t)) return "yes";
      return null;
    }
    function inPersonShade(t) {
      return /\b(no se|no estoy seguro|no estoy segura|no estoy seguro de|nose|ni idea|ver los tonos|ver las opciones|ver las muestras|ver los tonos alla|ver las pelicula|los veo alla|en persona|cuando llegue|cuando vaya|cuando pase|cuando vaya alla|prefiero verlos|prefiero ver|quiero verlos|quiero ver|mostrarme|muestras|opciones alla)\b/.test(t);
    }
    function nextMissing() {
      if (!ctx.ymm) return { step: "ymm", text: "¿Cuál es el año, la marca y el modelo?" };
      if (ctx.existingTint == null) return { step: "existing", text: "¿Ya tiene algún polarizado?" };
      if (!ctx.shade) return { step: "shade", text: "¿Qué tan oscuro lo quieres, o prefieres ver los tonos cuando llegues?" };
      ctx.ask = "done";
      return null;
    }
    var OLD_TINT = "Primero hay que quitar el polarizado viejo. Eso va en la cotización.";
    function withNext(parts) {
      if (ctx.existingTint === "yes" && parts.join(" ").indexOf("quitar el polarizado viejo") < 0) parts.push(OLD_TINT);
      var n = nextMissing();
      if (n) { ctx.ask = n.step; parts.push(n.text); }
      return bubbles(parts, []);
    }
    function answerIntake(raw, t) {
      if (ctx.ask === "ymm") {
        var y = extractYmm(raw);
        if (!y) return bubbles(["Necesito el año, la marca y el modelo. Por ejemplo: un Toyota Tundra 2022."], []);
        ctx.ymm = y; ctx.vehicle = y;
      } else if (ctx.ask === "existing") {
        var ex = explicitExisting(t);
        if (ex) ctx.existingTint = ex;
        else if (/^ (no se|no estoy seguro|no estoy segura|nose|ni idea) /.test(t)) ctx.existingTint = "unsure";
        else if (/^ (no|nop|nel|ninguno|ninguna|nada|para nada|negativo)( |$)/.test(t)) ctx.existingTint = "no";
        else ctx.existingTint = "yes";
      } else if (ctx.ask === "shade") {
        ctx.shade = inPersonShade(t) ? "Not sure, look at shades in person" : String(raw).replace(/\s+/g, " ").trim().slice(0, 80);
      }
      var parts = [];
      if (ctx.ask === "existing" && ctx.existingTint === "yes") parts.push(OLD_TINT);
      if (ctx.ask === "existing" && ctx.existingTint === "unsure") parts.push("Sin problema, lo revisamos cuando lo veamos. Si tiene polarizado viejo, hay que quitarlo primero y eso va en la cotización.");
      var n = nextMissing();
      if (n) { ctx.ask = n.step; parts.push(n.text); }
      else { ctx.ask = "done"; parts.push("Perfecto. Usa el formulario de cotización gratis y yo te doy seguimiento."); }
      return bubbles(parts, []);
    }
    // For the team: English, same shape as the English bot.
    function intakeSnapshot() {
      var bits = [];
      if (ctx.ymm || ctx.vehicle) bits.push("Vehicle: " + (ctx.ymm || ctx.vehicle));
      if (ctx.existingTint === "yes") bits.push("Existing tint: yes. Old tint comes off first, on the quote.");
      else if (ctx.existingTint === "no") bits.push("Existing tint: no.");
      else if (ctx.existingTint === "unsure") bits.push("Existing tint: not sure.");
      if (ctx.shade) bits.push("Shade: " + ctx.shade);
      return { vehicle: ctx.ymm || ctx.vehicle || "", existingTint: (ctx.existingTint === "yes" || ctx.existingTint === "no") ? ctx.existingTint : "", shade: ctx.shade || "", details: bits.join(" ") };
    }

    function windshieldReply(t) {
      if (/\b(bote|botes|barco|yate|lancha|marino|embarcacion|pontoon|velero)\b/.test(t)) {
        touch("windshield"); ctx.svc = "mar"; ctx.job = "boat windshield";
        return bubbles(["Sí hacemos parabrisas de botes.", "No tengo un precio listado para botes. " + WS_UNLISTED], []);
      }
      touch("windshield");
      ctx.svc = "auto";
      ctx.job = ctx.job || "full windshield";
      var copy = windshieldCopy(t + " " + norm(ctx.vehicle || ""), ctx.ymm || ctx.vehicle || "");
      return withNext(copy.split("\n\n"));
    }

    function leadResult(lead) {
      return {
        text: "Gracias, " + lead.name + ". Te llamaremos al **" + lead.phone + "** para acordar una hora para medir.",
        messages: ["Gracias, " + lead.name + ".", "Te llamaremos al **" + lead.phone + "** para acordar una hora para medir."],
        quick: [],
        lead: { name: lead.name, phone: lead.phone, interest: interest(), topics: topicNote() }
      };
    }

    function priceAnswer() {
      touch("pricing");
      if (ctx.svc === "auto") {
        if (ctx.ymm || ctx.vehicle) {
          var label = ctx.ymm || ctx.vehicle;
          var bit = ctx.job ? "Para " + labelJob(ctx.job) + " en tu " + label : "Para tu " + label;
          return withNext([bit + ": el precio se da desde el inicio según el tamaño del vehículo, así que no tengo una cifra fija.", WS_UNLISTED]);
        }
        ctx.ask = "ymm";
        return bubbles(["El precio de los carros se da desde el inicio según el tamaño del vehículo, así que depende de lo que manejes.", "¿Cuál es el año, la marca y el modelo?"], []);
      }
      if (ctx.svc === "res") {
        return offerLead("Para casas y construcción nueva, la película se **cobra por pie cuadrado, según la película que elijas**, después de medir en el lugar. Ves cada ventana, cada película y cada pie cuadrado en una cotización por escrito antes de que empecemos.\nNo puedo dar una cifra por pie sin saber el vidrio y la película. " + WS_UNLISTED, [CHIP_QUOTE]);
      }
      if (ctx.svc === "com") {
        return offerLead("Para edificios recibes una **cotización por escrito, con precio por pie cuadrado según el tipo de película**, con cada ventana, película y pie cuadrado detallados antes de empezar.\nNo puedo dar una cifra sin saber el vidrio y la película. " + WS_UNLISTED, [CHIP_QUOTE]);
      }
      if (ctx.svc === "mar") { touch("marine"); return offerLead(KB.mar, [CHIP_QUOTE]); }
      ctx.awaiting = "svcpick";
      return bubbles(["Los carros tienen precio desde el inicio según el tamaño del vehículo. Las casas y los edificios se cobran por pie cuadrado.", "¿Es para un carro, una casa o un negocio?"], []);
    }
    function labelJob(j) {
      return j === "front doors" ? "las puertas delanteras" : j === "full vehicle" ? "el vehículo completo" : j === "old-tint removal" ? "quitar el polarizado viejo" : j === "windshield strip" ? "la franja del parabrisas" : "el parabrisas completo";
    }

    function core(raw) {
      var t = norm(raw);
      var text = String(raw || "").trim();
      if (!text) return bubbles(["¿Qué te gustaría polarizar?"], []);

      var s = svcOf(t);
      if (s) ctx.svc = s;

      // ----- Lead flow in progress -----
      if (ctx.lead) {
        var ph = extractPhone(text);
        var sc0 = scores(t), top0 = sc0[0];
        if (top0 && top0.id === "no") { ctx.lead = null; return bubbles(["Sin problema.", "Llama al " + PHONE + " cuando estés listo."], []); }
        if (ctx.lead.step === "name") {
          if (ph) ctx.lead.phone = ph;
          var nm = extractName(text);
          var looksQuestion = /\?/.test(text) || /^(como|que|cual|cuales|cuanto|cuanta|cuando|donde|quien|por que|puedo|pueden|hacen|tienen|se puede|es|son|hay)\b/i.test(norm(text).trim());
          if (nm && !looksQuestion) {
            ctx.lead.name = nm;
            if (ctx.lead.phone) { var L = ctx.lead; ctx.lead = null; ctx.leadsSaved++; return leadResult(L); }
            ctx.lead.step = "phone";
            return bubbles(["Mucho gusto, " + ctx.lead.name + ".", "¿Cuál es el mejor número para comunicarnos contigo?"], []);
          }
          if (!looksQuestion) return bubbles(["Perdón, no te entendí.", "¿Cómo te llamas?"], []);
        } else if (ctx.lead.step === "phone") {
          if (ph) { ctx.lead.phone = ph; var L2 = ctx.lead; ctx.lead = null; ctx.leadsSaved++; return leadResult(L2); }
          if (!/\?/.test(text) && !(top0 && top0.s >= 4)) return bubbles(["Necesito un número de 10 dígitos, como (239) 555-0123.", "¿Cuál es el mejor número?"], []);
        }
      }

      remember(text, t);

      var sc = scores(t), top = sc[0], res = null;

      var sideQuestion = top && (top.id === "whoareyou" || (top.id === "law" && ctx.ask !== "shade" && /\b(legal|ilegal|multa|ticket)\b/.test(t)));
      if (ctx.ask && ctx.ask !== "done" && !asksWindshield(t) && !sideQuestion) {
        var taken = answerIntake(text, t);
        if (taken) return taken;
      }

      // Windshield questions get a price and the quote form. Tint rules stay out.
      if (asksWindshield(t)) return windshieldReply(t);

      if (ctx.awaiting === "vehicle" && !(top && top.s >= 5 && top.id !== "auto")) {
        var vm = text.match(/\b(19|20)\d{2}\b.*|\b(tesla|toyota|honda|ford|chevy|chevrolet|bmw|mercedes|audi|lexus|jeep|dodge|ram|nissan|hyundai|kia|subaru|mazda|volkswagen|vw|gmc|cadillac|acura|infiniti|volvo|porsche|land rover|range rover|rivian|lucid)\b.*/i);
        if (vm || (text.split(" ").length <= 6 && !/\?/.test(text) && !(top && top.s >= 4))) {
          ctx.vehicle = text.replace(/[.!]+$/, "").slice(0, 60);
          ctx.awaiting = "job";
          touch("vehicle: " + ctx.vehicle);
          return bubbles(["Entendido, el " + ctx.vehicle + ".", "¿Qué te gustaría polarizar?"], []);
        }
        ctx.awaiting = null;
      }
      if (ctx.awaiting === "job" && /\b(parabrisas|franja|banda|visera|ceja)\b/.test(t) && !(top && top.s >= 6 && top.id !== "removal")) {
        ctx.awaiting = null;
        return windshieldReply("parabrisas " + (ctx.vehicle || "") + " " + t);
      }
      if (ctx.awaiting === "job" && /\b(completo|completa|todas las ventanas|todo|entero|delanteras?|puertas?|quitar|remover|polarizado viejo|no se|no estoy seguro|ayudame|recomienda\w*)\b/.test(t) && !(top && top.s >= 6 && top.id !== "removal")) {
        var job = /completo|completa|todas|todo|entero/.test(t) ? "full vehicle" : /delantera|puerta/.test(t) ? "front doors" : /quitar|remover|viejo/.test(t) ? "old-tint removal" : "not sure yet";
        ctx.job = job; ctx.awaiting = null; touch("job: " + job);
        var pre = job === "not sure yet" ? "Sin problema, definimos las ventanas cuando lo veamos." : "Perfecto: " + labelJob(job) + (ctx.vehicle ? " en el " + ctx.vehicle : "") + ".";
        return bubbles([pre, "El precio se da desde el inicio según el tamaño del vehículo, así que no voy a dar una cifra. " + WS_UNLISTED], []);
      }

      // Short yes / no
      if (top && top.id === "yes" && (ctx.offered || ctx.awaiting)) { if (ctx.offered) return startLead(); }
      if (top && top.id === "no" && ctx.offered) { ctx.offered = false; return bubbles(["Sin problema.", "¿Qué te gustaría polarizar?"], []); }
      if (top && top.id === "yes" && !ctx.offered) return bubbles(["Claro.", "¿Qué te gustaría polarizar?"], []);
      if (top && top.id === "no") return bubbles(["Sin problema.", "¿Qué te gustaría polarizar?"], []);

      // Explicit quote or callback requests, including the chips
      if (/\b(mi cotizacion|quiero (mi |una )?cotizacion|cotizacion exacta|cotizacion gratis|una cotizacion|quiero cotizar)\b/.test(t) || (top && top.id === "callback" && top.s >= 4)) {
        var want = /\b(agendar|agenda|cita|programar|reservar|visita|vengan|pasen|medir)\b/.test(t) ? "Perfecto, te anotamos. El equipo te responde con los siguientes pasos y una hora para medir." : "";
        if (ctx.svc === "auto" && !ctx.vehicle) { ctx.awaiting = "vehicle"; return bubbles([(want || "Claro, vamos a cotizarte."), "¿Qué manejas (año, marca y modelo)?"], []); }
        return startLead(want);
      }

      var ids = sc.filter(function (x) { return x.s >= 3; }).map(function (x) { return x.id; });
      var primary = top ? top.id : null;
      if (ids.indexOf("area") >= 0 && (ids.indexOf("process") >= 0 || ids.indexOf("timing") >= 0) && !/\b(precio|cuesta|cuanto)\b/.test(t)) {
        touch("area"); touch("process");
        return offerLead(areaAnswer(t) + "\n\n" + KB.process + "\n\nEl primer paso más rápido es pedir una cotización: te respondemos con los siguientes pasos y una hora para medir.", [CHIP_QUOTE]);
      }

      switch (primary) {
        case "greet": return bubbles(greetParts(), []);
        case "thanks": return { text: "Con gusto. ¿Algo más?", quick: [] };
        case "bye": return { text: "Perfecto. Llama al " + PHONE + " cuando quieras, o déjanos tu nombre y número y te contactamos.", quick: [CHIP_QUOTE2] };
        case "whoareyou":
          if (/\b(bot|robot|chatgpt|maquina|persona real|humano|humana|real|ia|inteligencia artificial)\b/.test(t)) {
            return { text: "Soy el asistente virtual de PerformCore. Si quieres que Sean te contacte personalmente, usa el formulario de cotización gratis y él se encarga.", quick: ["Quiero mi cotización gratis"] };
          }
          return { text: "Soy " + personaName() + ". Atiendo las preguntas del equipo de PerformCore.", quick: [] };
        case "contact": touch("contact"); return offerLead(KB.contact, [CHIP_QUOTE]);
        case "services": touch("services"); return { text: KB.about + "\n\nTres divisiones: **Residencial** (casas y construcción nueva), **Comercial** (oficinas, gimnasios, plazas) y **Automotriz** (carros, camionetas y SUVs).", quick: ["¿Cuánto cuesta polarizar mi carro?", "¿Pueden hacer mi oficina o local?"] };
        case "price": return priceAnswer();
        case "law": touch("florida law"); ctx.svc = ctx.svc || "auto"; res = lawAnswer(t); return bubbles(ctx.vehicle ? [res + " Eso aplica para el " + ctx.vehicle + "."] : [res, "¿Qué manejas?"], []);
        case "heat":
          touch("heat");
          if (ctx.svc === "auto" && SVC.auto.test(t) && !SVC.res.test(t)) return offerLead(KB.heatAuto + "\n\nTrabajos que hacemos: vehículo completo, puertas delanteras, franjas del parabrisas y remoción de polarizado viejo.", [CHIP_QUOTE]);
          return offerLead(KB.heat, [CHIP_QUOTE]);
        case "glare": touch("glare"); return offerLead(KB.glare, [CHIP_QUOTE]);
        case "uv": touch("uv"); return offerLead(KB.uv, [CHIP_QUOTE]);
        case "privacy": touch("privacy"); return offerLead(KB.privacy, [CHIP_QUOTE]);
        case "security": touch("security film"); return offerLead(KB.security, [CHIP_QUOTE]);
        case "removal": touch("tint removal"); ctx.svc = "auto"; ctx.job = "old-tint removal"; ctx.awaiting = "vehicle"; return { text: KB.removal + "\n\n¿Qué manejas (año, marca y modelo)?", quick: [] };
        case "process": touch("process"); return offerLead(KB.process, [CHIP_QUOTE]);
        case "timing":
          touch("timing");
          if (/\b(cuanto (tarda|tardan|demora|demoran|tiempo|se tarda|se demora)|todo el dia|tiempo de espera)\b/.test(t)) return offerLead("No tengo a la mano cuánto dura cada trabajo, porque depende del vehículo o de cuántas ventanas sean. Primero medimos, y luego se definen la cotización y el calendario. En la revisión final hablamos del tiempo de curado y los cuidados.", [CHIP_QUOTE]);
          return offerLead("El primer paso es pedir una cotización: te respondemos con los siguientes pasos y una hora para medir. No puedo prometer una fecha desde aquí, pero el equipo la acuerda contigo.", [CHIP_QUOTE]);
        case "area": touch("area"); return offerLead(areaAnswer(t), [CHIP_QUOTE]);
        case "warranty":
          touch("guarantee question");
          return bubbles(["Sí. Cumplimos con el estándar de la industria de 95% libre de contaminación en la película. Unas pocas motas dentro de ese margen son normales.", "Si ves burbujas, desprendimiento, bordes levantados o contaminación más allá de eso dentro de los 30 días, tráelo de vuelta y lo rehacemos gratis. Eso empieza cuando el trabajo está pagado en su totalidad."], []);
        case "brands": touch("film brands question"); return defer("la lista de marcas y tipos de película");
        case "hours": touch("hours question"); return offerLead("No tengo nuestro horario a la mano. Llama al " + PHONE + " o déjame tu número y el equipo te contesta.", [CHIP_QUOTE]);
        case "payment": touch("payment question"); return defer("los detalles de pagos y depósitos");
        case "builder": touch("builders"); return offerLead(KB.builder, [CHIP_QUOTE]);
        case "callback": return startLead();
      }

      if (s === "auto" || (ctx.svc === "auto" && SVC.auto.test(t))) {
        touch("automotive");
        if (ctx.job && ctx.job !== "full windshield") return priceAnswer();
        if (ctx.vehicle) return bubbles(["Entendido, el " + ctx.vehicle + ".", "¿Qué te gustaría polarizar?"], []);
        return bubbles(["Sí, hacemos carros, camionetas y SUVs.", "¿Qué te gustaría polarizar?"], []);
      }
      if (s === "res") { touch("residential"); return offerLead(KB.res, ["¿De verdad enfría la película mi casa?", CHIP_QUOTE]); }
      if (s === "com") { touch("commercial"); return offerLead(KB.com, [CHIP_QUOTE]); }
      if (s === "mar") { touch("marine"); return offerLead(KB.mar, [CHIP_QUOTE]); }

      if (extractPhone(text)) {
        var nm2 = extractName(text);
        if (nm2) { ctx.leadsSaved++; return leadResult({ name: nm2, phone: extractPhone(text) }); }
        ctx.lead = { step: "name", phone: extractPhone(text) };
        return { text: "Recibí tu número. ¿Cómo te llamas?", quick: [] };
      }

      touch("other question");
      return bubbles(["Buena pregunta. No tengo esa respuesta, así que no voy a adivinar.", "Sean te la puede responder en la cotización."], []);
    }

    function handle(raw) {
      var t = norm(raw);
      if (ctx.awaiting === "svcpick") {
        var s = svcOf(t) || (/\bmi carro\b|\bmi camioneta\b|\bmi troca\b/.test(t) ? "auto" : /\bmi casa\b/.test(t) ? "res" : /\bmi negocio\b|\bmi oficina\b/.test(t) ? "com" : null);
        if (s) { ctx.svc = s; ctx.awaiting = null; return priceAnswer(); }
        ctx.awaiting = null;
      }
      return core(raw);
    }

    return {
      handle: function (x) { var r = handle(x); if (r) r.intake = intakeSnapshot(); return r; },
      greeting: function () { return bubbles(greetParts(), []); },
      state: ctx
    };
  }

  var SUGGESTED_QUESTIONS = [
    "¿Cuánto cuesta polarizar mi carro?",
    "¿Qué polarizado es legal en Florida?",
    "¿De verdad enfría la película mi casa?",
    "¿Pueden hacer mi oficina o local?",
    "¿Atienden Cape Coral y cómo funciona?"
  ];

  return { create: create, SUGGESTED_QUESTIONS: SUGGESTED_QUESTIONS, PHONE: PHONE, EMAIL: EMAIL, personaName: personaName, _norm: norm, _extractPhone: extractPhone, _extractName: extractName };
});

/* English / Spanish switch for performcoregroup.com.
   No third-party script and no network calls. The Spanish below is hand written
   (Latin American Spanish, informal "tu"). English stays the default.
   The choice is remembered in localStorage ("pc-lang"). On a first visit, a browser
   set to Spanish gets Spanish. Lead details stay in English for the team, plus a
   "Language" note. */
(function () {
  "use strict";

  var KEY = "pc-lang";
  var PHONE = "(239) 296-9853";

  /* ---------- Page text: exact English -> Spanish ---------- */
  var ES = {
    "Naples, FL · Collier & Lee counties": "Naples, FL · Collier y Lee",
    "The most thorough window tint in Naples.": "El polarizado de ventanas más completo de Naples.",
    "Guaranteed, or we redo it free*": "Garantizado, o lo rehacemos gratis*",
    "Beat heat, glare, UV, and fading. Auto, home, commercial, and marine.": "Combate el calor, el reflejo, los rayos UV y la decoloración. Auto, hogar, comercial y marino.",
    "Call (239) 296-9853": "Llama al (239) 296-9853",
    "Get my free quote": "Pide mi cotización gratis",
    "Free exact quote": "Cotización exacta gratis",
    "No email needed": "No necesitas correo electrónico",
    "Need a quick answer?": "¿Necesitas una respuesta rápida?",
    "sq ft of film applied": "pies cuadrados de película instalados",
    "divisions: auto, home, commercial, marine": "divisiones: auto, hogar, comercial y marino",
    "counties: Collier & Lee": "condados: Collier y Lee",
    "Free": "Gratis",
    "exact written quote, every window listed": "cotización exacta por escrito, con cada ventana detallada",
    "What film does": "Lo que hace la película",
    "Four problems. One film.": "Cuatro problemas. Una sola película.",
    "Heat": "Calor",
    "Rooms facing the afternoon sun stay cooler, and the AC runs less.": "Los cuartos que reciben el sol de la tarde se mantienen más frescos y el aire acondicionado trabaja menos.",
    "Get a free quote →": "Pide una cotización gratis →",
    "Glare": "Reflejo",
    "Screens and TVs you can actually see at 4 p.m.": "Pantallas y televisores que sí se ven a las 4 p. m.",
    "UV and fading": "Rayos UV y decoloración",
    "Floors, furniture and art hold their color longer.": "Los pisos, los muebles y el arte conservan su color por más tiempo.",
    "Privacy": "Privacidad",
    "Daytime privacy films for street-facing glass and storefronts.": "Películas de privacidad para el día, para vidrios que dan a la calle y vitrinas de negocios.",
    "Not sure which film you need? We measure on site and put every film and square foot on your written quote.": "¿No sabes qué película necesitas? Medimos en el lugar y ponemos cada película y cada pie cuadrado en tu cotización por escrito.",
    "Want to know what it costs for your glass?": "¿Quieres saber cuánto cuesta para tus vidrios?",
    "Watch the work": "Mira el trabajo",
    "Watch the work: 32 seconds on the blue Lamborghini": "Mira el trabajo: 32 segundos con el Lamborghini azul",
    "Like what you see? Talk to Sean.": "¿Te gusta lo que ves? Habla con Sean.",
    "Why people call us": "Por qué nos llaman",
    "Southwest Florida sun is brutal on your glass.": "El sol del suroeste de Florida es brutal con tus vidrios.",
    "The problem": "El problema",
    "Heat, glare, UV": "Calor, reflejo y rayos UV",
    "Your car is an oven. Afternoon sun cooks the rooms that face it.": "Tu carro es un horno. El sol de la tarde calienta los cuartos que dan hacia él.",
    "What makes it worse": "Lo que lo empeora",
    "Rushed tint costs you twice": "Un polarizado hecho a la carrera te cuesta el doble",
    "Dust, bubbles, gaps at the edges. Then you pay again to redo it.": "Polvo, burbujas, huecos en los bordes. Y luego pagas otra vez para rehacerlo.",
    "Your next step": "Tu siguiente paso",
    "Do it thorough, do it once": "Hazlo bien, hazlo una sola vez",
    "We measure, quote in writing, prep the glass, trim every edge and walk it with you.": "Medimos, cotizamos por escrito, preparamos el vidrio, recortamos cada borde y revisamos todo contigo.",
    "Get it done right the first time.": "Que quede bien desde la primera vez.",
    "Collier & Lee counties": "Condados de Collier y Lee",
    "Real work": "Trabajo real",
    "Real work on real cars, buildings and boats.": "Trabajo real en carros, edificios y botes de verdad.",
    "Auto": "Auto",
    "Commercial": "Comercial",
    "Marine": "Marino",
    "Tinting the Key West Express ferry": "Polarizando el ferri Key West Express",
    "Home": "Hogar",
    "Reflective film, Naples-area home": "Película reflectiva, casa en el área de Naples",
    "Cuts the sun's glare and heat coming in, with daytime privacy and a mirror look from outside.": "Reduce el reflejo y el calor del sol que entra, con privacidad de día y un acabado de espejo por fuera.",
    "The house, after the reflective film went on.": "La casa, ya con la película reflectiva.",
    "From outside: the mirror look, with daytime privacy.": "Por fuera: el acabado de espejo, con privacidad de día.",
    "The dogs enjoying their new view without the sun beaming in their face.": "Los perros disfrutando su nueva vista sin el sol pegándoles en la cara.",
    "Residential · Reflective film": "Residencial · Película reflectiva",
    "Cooler inside, private by day, clear view out": "Más fresco adentro, privacidad de día y la vista siempre clara",
    "A Naples-area home in reflective film: less glare and heat coming in, with a mirror look and daytime privacy from outside.": "Una casa del área de Naples con película reflectiva: menos reflejo y calor adentro, con acabado de espejo y privacidad de día por fuera.",
    "The house": "La casa",
    "A clean finish from the street": "Un acabado limpio desde la calle",
    "Reflective film on the arched windows, sleek and even.": "Película reflectiva en las ventanas en arco, elegante y pareja.",
    "From outside": "Por fuera",
    "The mirror look": "El acabado de espejo",
    "Daytime privacy, with palms and sky reflected in the glass.": "Privacidad de día, con las palmeras y el cielo reflejados en el vidrio.",
    "From inside": "Por dentro",
    "The dogs' new favorite view": "La nueva vista favorita de los perros",
    "Front of the house": "Frente de la casa",
    "Palm trees in front of the arched windows.": "Palmeras frente a las ventanas en arco.",
    "Palms reflecting in the window": "Palmeras reflejadas en la ventana",
    "Close-up of the arched window from outside.": "Acercamiento de la ventana en arco desde afuera.",
    "Looking out from inside": "Mirando hacia afuera desde adentro",
    "A dog by the arched window, with the palms and yard outside.": "Un perro junto a la ventana en arco, con las palmeras y el jardín afuera.",
    "Want this finish on your car, building or boat?": "¿Quieres este acabado en tu carro, edificio o bote?",
    "Want this on your boat? Talk to Sean.": "¿Lo quieres en tu bote? Habla con Sean.",
    "What we tint": "Lo que polarizamos",
    "Cars, homes, businesses and boats.": "Carros, casas, negocios y botes.",
    "Full vehicle, front doors, windshield strips, old-tint removal. Priced up front by vehicle size.": "Vehículo completo, puertas delanteras, franjas del parabrisas y remoción de polarizado viejo. Precio claro desde el inicio, según el tamaño del vehículo.",
    "Auto tint prices are plus Florida sales tax at checkout (6% in Collier County, 6.5% in Lee County). Sean confirms the exact price on a written quote after seeing the vehicle. Standard full tint (sides and rear) starts at $285 for a sedan or coupe, $305 for a luxury sedan or coupe (BMW, Mercedes, Audi or Lexus), $340 for an SUV or pickup, and $390 for a large SUV or van. Exotics from $465. Ceramic full tint starts at $390 for a sedan or coupe, $410 for a luxury sedan or coupe, $440 for an SUV or pickup, and $515 for a large SUV or van. Exotics from $595. Two front windows are $160 in standard film and $205 in ceramic, or $205 to $235 on an exotic. A full windshield is $160 on a car, SUV, or small or midsize truck, $185 to $210 on a full-size truck, and $210 on a heavy-duty truck. Exotic windshields are priced on the written quote. A windshield sun visor strip is a flat $70. Old tint removal is $105 for the first hour and $80 for each additional hour.": "Los precios del polarizado de auto son más el impuesto de Florida al pagar (6% en el condado de Collier, 6.5% en el condado de Lee). Sean confirma el precio exacto en una cotización por escrito después de ver el vehículo. El polarizado completo estándar (lados y vidrio de atrás) empieza en $285 para un sedán o coupé, $305 para un sedán o coupé de lujo (BMW, Mercedes, Audi o Lexus), $340 para una SUV o pickup y $390 para una SUV grande o van. Los exóticos desde $465. El polarizado completo en cerámica empieza en $390 para un sedán o coupé, $410 para un sedán o coupé de lujo, $440 para una SUV o pickup y $515 para una SUV grande o van. Los exóticos desde $595. Las dos ventanas de enfrente cuestan $160 en película estándar y $205 en cerámica, o de $205 a $235 en un exótico. Un parabrisas completo cuesta $160 en un carro, SUV o camioneta pequeña o mediana, de $185 a $210 en una camioneta de tamaño completo y $210 en una de trabajo pesado. El parabrisas de un exótico se cotiza por escrito. La franja del parabrisas (visera) es $70 fijos. Quitar el polarizado viejo cuesta $105 la primera hora y $80 cada hora adicional.",
    "Auto tint only: pay the $50 booking deposit to hold your slot. It comes off the final tint price, and there is no tax on the deposit.": "Solo para polarizado de auto: paga el depósito de $50 para apartar tu cita. Se descuenta del precio final del polarizado, y el depósito no lleva impuesto.",
    "Homes and new construction. Measured on site, priced per square foot by the film you pick.": "Casas y construcción nueva. Medimos en el lugar y el precio es por pie cuadrado, según la película que elijas.",
    "Offices, gyms and plazas. Less heat and glare, scheduled around your hours.": "Oficinas, gimnasios y plazas comerciales. Menos calor y reflejo, con la instalación programada según tu horario.",
    "Boat windshields and cabin glass. Free exact written quote.": "Parabrisas y vidrios de cabina de botes. Cotización exacta por escrito, gratis.",
    "How to measure": "Cómo medir",
    "How to measure your windows": "Cómo medir tus ventanas",
    "▶ How to measure your windows (homes and businesses)": "▶ Cómo medir tus ventanas (casas y negocios)",
    "A 38-second how-to: measure each window, turn it into square feet, and add them up. Send us your measurements, or let Sean measure for free.": "Un tutorial de 38 segundos: mide cada ventana, conviértela en pies cuadrados y suma todo. Mándanos tus medidas, o deja que Sean mida gratis.",
    "Got your measurements? Get your free quote.": "¿Ya tienes tus medidas? Pide tu cotización gratis.",
    "Tap your type of job, or just call.": "Toca tu tipo de trabajo, o simplemente llama.",
    "How a job runs": "Cómo es un trabajo",
    "No guessing on price.": "Sin adivinar el precio.",
    "Call or ask for a quote": "Llama o pide una cotización",
    "We reply with next steps and a time to measure.": "Te respondemos con los siguientes pasos y una hora para medir.",
    "Site visit and measure": "Visita y medición",
    "We look at the glass, the sun and what's bothering you.": "Revisamos el vidrio, el sol y lo que te molesta.",
    "Written quote": "Cotización por escrito",
    "Every window, film and square foot, before we start.": "Cada ventana, cada película y cada pie cuadrado, antes de empezar.",
    "Clean install and walkthrough": "Instalación limpia y revisión final",
    "Glass prepped, edges trimmed. We check every pane with you.": "Vidrio preparado y bordes recortados. Revisamos cada vidrio contigo.",
    "Start with step one.": "Empieza por el primer paso.",
    "Get your free quote. We'll call you back.": "Pide tu cotización gratis. Te devolvemos la llamada.",
    "Name and phone is all we need. Prefer to talk now?": "Solo necesitamos tu nombre y tu teléfono. ¿Prefieres hablar ahora?",
    "Your name": "Tu nombre",
    "Best phone number": "Mejor número de teléfono",
    "Vehicle or property (optional)": "Vehículo o propiedad (opcional)",
    "Service": "Servicio",
    "Choose one": "Elige uno",
    "Automotive": "Automotriz",
    "Residential": "Residencial",
    "Not sure / a mix": "No estoy seguro / una mezcla",
    "Website": "Sitio web",
    "No email needed. Free exact quote, no obligation.": "No necesitas correo electrónico. Cotización exacta gratis, sin compromiso.",
    "Got it, thank you!": "¡Recibido, gracias!",
    "The team will call you with your exact quote and a time to measure.": "El equipo te llamará con tu cotización exacta y una hora para medir.",
    "Need us sooner? Call (239) 296-9853": "¿Nos necesitas antes? Llama al (239) 296-9853",
    "Window tint and film. Naples, Florida. Serving Collier and Lee County.": "Polarizado y película para ventanas. Naples, Florida. Atendemos los condados de Collier y Lee.",
    "Tap to call": "Llamar ahora",
    "Free quote": "Cotizar gratis",
    "*Our workmanship guarantee: we meet the industry standard of 95% contamination-free film. If you see bubbles, peeling, lifting edges, or contamination under the film beyond that standard within 30 days of install, bring it back and we'll redo the affected window(s) free. Guarantee starts once the job is paid in full. Not covered: damage from accidents, scratches, cleaning with ammonia or abrasive products, rolling windows down before the cure time we give you, normal curing haze or small water pockets that clear on their own in the first few weeks, existing glass chips or cracks, defroster lines, or tint removed or altered by someone else. Film itself is covered by the manufacturer's warranty, where offered. Shade and legal-limit choices are the customer's. Questions: (239) 296-9853 or hello@performcoregroup.com.":
      "*Nuestra garantía de mano de obra: cumplimos con el estándar de la industria de 95% libre de contaminación en la película. Si ves burbujas, desprendimiento, bordes levantados o contaminación bajo la película más allá de ese estándar dentro de los 30 días posteriores a la instalación, tráelo de vuelta y rehacemos gratis la(s) ventana(s) afectada(s). La garantía comienza una vez que el trabajo esté pagado en su totalidad. No cubre: daños por accidentes, rayones, limpieza con amoníaco o productos abrasivos, bajar las ventanas antes del tiempo de curado que te indicamos, la neblina normal del curado o pequeñas bolsas de agua que desaparecen solas en las primeras semanas, astillas o grietas que ya tenga el vidrio, líneas del desempañador, ni polarizado que haya sido removido o alterado por otra persona. La película en sí está cubierta por la garantía del fabricante, cuando la ofrece. La elección del tono y de los límites legales es responsabilidad del cliente. Preguntas: (239) 296-9853 o hello@performcoregroup.com."
  };

  /* Attributes: exact English -> Spanish (aria-label, placeholder, alt, data-alt) */
  var ES_ATTR = {
    "Call PerformCore at (239) 296-9853": "Llamar a PerformCore al (239) 296-9853",
    "Need a quick answer?": "¿Necesitas una respuesta rápida?",
    "Front of a one-story Naples-area home with arched windows and palm trees": "Frente de una casa de un piso en el área de Naples, con ventanas en arco y palmeras",
    "Arched window seen from outside with reflective film, mirroring the palm trees and sky": "Ventana en arco vista desde afuera con película reflectiva, que refleja las palmeras y el cielo",
    "Two dogs looking out the same arched window from inside, with a clear view of the yard": "Dos perros mirando por la misma ventana en arco desde adentro, con una vista clara del jardín",
    "Two dogs sitting on the windowsill, looking out the arched window from inside at a bright, clear view of the palms and yard": "Dos perros sentados en el borde de la ventana, mirando por la ventana en arco desde adentro hacia una vista clara y luminosa de las palmeras y el jardín",
    "Front of a Naples-area home with reflective window film": "Frente de una casa en el área de Naples con película reflectiva en las ventanas",
    "Home window tint": "Polarizado de ventanas de casa",
    "Close chat": "Cerrar el chat",
    "Ask by voice": "Preguntar por voz",
    "Your question": "Tu pregunta",
    "Ask anything…": "Pregunta algo…",
    "Read answers out loud": "Leer las respuestas en voz alta",
    "Send": "Enviar",
    "Proof": "Datos de la empresa",
    "Call or get a quote": "Llamar o pedir una cotización",
    "Name": "Nombre",
    "Year, make and model, address, or boat": "Año, marca y modelo, dirección o bote",
    "Muted looping clip of the blue Lamborghini tint job": "Video corto en bucle y sin sonido del trabajo de polarizado del Lamborghini azul",
    "Muted looping clip of Sean tinting the Key West Express ferry": "Video corto en bucle y sin sonido de Sean polarizando el ferri Key West Express",
    "Sean heat-gunning window film onto a Key West Express ferry window": "Sean aplicando calor con una pistola de calor a la película de una ventana del ferri Key West Express",
    "Baby-blue Lamborghini driving down a palm-lined Florida road": "Lamborghini azul claro circulando por una calle de Florida bordeada de palmeras",
    "Baby-blue Lamborghini rolling down a palm-lined road in Naples": "Lamborghini azul claro avanzando por una calle con palmeras en Naples",
    "Close-up of a yellow heat gun shrinking window film onto a car door window": "Primer plano de una pistola de calor amarilla ajustando la película en la ventana de una puerta de carro",
    "Finished baby-blue Lamborghini parked in the shop bay with tinted windows": "Lamborghini azul claro terminado, con las ventanas polarizadas, estacionado en el taller",
    "Black Jeep Grand Wagoneer with dark tinted windows parked outside": "Jeep Grand Wagoneer negro con ventanas muy polarizadas, estacionado afuera",
    "Two-story commercial office building with dark tinted window bands and a palm tree in front": "Edificio de oficinas de dos pisos con franjas de ventanas muy polarizadas y una palmera al frente",
    "Black boat with a curved windshield docked on the water": "Bote negro con parabrisas curvo, atracado en el agua",
    "Sean squeegeeing window film onto a baby-blue Lamborghini Huracan in the shop": "Sean pasando la espátula sobre la película en un Lamborghini Huracán azul claro, en el taller",
    "Sean holding window film up to a Key West Express ferry window": "Sean sosteniendo la película contra una ventana del ferri Key West Express",
    "Sean squeegeeing window film along the bottom of a Key West Express ferry window": "Sean pasando la espátula por la parte de abajo de la película en una ventana del ferri Key West Express",
    "Home window film installation": "Instalación de película en las ventanas de una casa",
    "Black Jeep Grand Wagoneer with dark tinted windows": "Jeep Grand Wagoneer negro con ventanas muy polarizadas",
    "Two-story commercial office building with dark tinted window bands": "Edificio de oficinas de dos pisos con franjas de ventanas muy polarizadas"
  };
  var ES_TITLE = "PerformCore | Polarizado de ventanas en Naples, garantizado";
  var EN_TITLE = null;
  var ES_DESC = "PerformCore instala película y polarizado para ventanas en Naples, Florida. Auto, hogar, comercial y marino. Atendemos los condados de Collier y Lee. Cotización exacta por escrito, gratis.";

  /* ---------- Strings used by scripts (the form, the chat) ---------- */
  var UI = {
    en: {
      chatName: "{name} from PerformCore",
      chatSub: "Text me a question. I'll keep it short.",
      chatLog: "Chat with {name} from PerformCore",
      sentNote: "Sent. The team will call you at the number you gave.",
      sendFailNote: "Couldn't send that just now. Please call",
      orEmail: "or email",
      voiceOn: "Voice replies on.",
      micAsk: "Ask by voice",
      micListening: "Listening, tap to stop",
      nameErr: "Please add your name.",
      phoneErr: "Please add a 10-digit phone number.",
      sending: "Sending…",
      getQuote: "Get my free quote",
      reference: "Reference {ref}",
      formFail: "Couldn't send that just now. Please call (239) 296-9853.",
      langNote: "",
      speechLang: "en-US"
    },
    es: {
      chatName: "{name} de PerformCore",
      chatSub: "Escríbeme tu pregunta. Te respondo corto.",
      chatLog: "Chat con {name} de PerformCore",
      sentNote: "Enviado. El equipo te llamará al número que nos diste.",
      sendFailNote: "No pudimos enviarlo en este momento. Por favor llama al",
      orEmail: "o escribe a",
      voiceOn: "Respuestas por voz activadas.",
      micAsk: "Preguntar por voz",
      micListening: "Escuchando, toca para detener",
      nameErr: "Por favor escribe tu nombre.",
      phoneErr: "Por favor escribe un número de teléfono de 10 dígitos.",
      sending: "Enviando…",
      getQuote: "Pide mi cotización gratis",
      reference: "Referencia {ref}",
      formFail: "No pudimos enviarlo en este momento. Por favor llama al (239) 296-9853.",
      langNote: "Language: Spanish (Idioma: Español).",
      speechLang: "es-US"
    }
  };

  /* Known English validation messages (from lead.js and the quote function) -> Spanish */
  var ERR_ES = {
    "Please add your name.": "Por favor escribe tu nombre.",
    "That phone number doesn't look right.": "Ese número de teléfono no parece correcto.",
    "That email doesn't look right.": "Ese correo electrónico no parece correcto.",
    "Please add a phone number or an email.": "Por favor agrega un teléfono o un correo electrónico.",
    "Add a phone number or an email.": "Agrega un teléfono o un correo electrónico.",
    "Pick a service.": "Elige un servicio.",
    "Tell us what you're hoping to fix.": "Cuéntanos qué quieres resolver.",
    "Name is required (up to 100 characters).": "El nombre es obligatorio (hasta 100 caracteres).",
    "Please send the form again.": "Por favor envía el formulario otra vez."
  };

  /* ---------- State ---------- */
  var lang = "en";
  var listeners = [];
  var origText = new WeakMap();
  var origAttr = new WeakMap();
  var SKIP = "#pc-log,#pc-chips,#pc-launch-name,#pc-title,#pc-sub,.lang";
  var ATTRS = ["aria-label", "placeholder", "alt", "data-alt"];

  function collapse(s) { return String(s).replace(/\s+/g, " ").trim(); }
  function skipped(el) { return !!(el && el.closest && el.closest(SKIP)); }

  function readStored() {
    try { var v = window.localStorage.getItem(KEY); return v === "es" || v === "en" ? v : null; } catch (e) { return null; }
  }
  function writeStored(v) { try { window.localStorage.setItem(KEY, v); } catch (e) {} }
  function browserWantsSpanish() {
    var l = (navigator.languages && navigator.languages[0]) || navigator.language || "";
    return /^es(\b|-|_)/i.test(String(l));
  }

  function applyDom(toLang) {
    var es = toLang === "es";
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode;
        if (!p || p.nodeName === "SCRIPT" || p.nodeName === "STYLE" || skipped(p)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [], n;
    while ((n = w.nextNode())) nodes.push(n);
    nodes.forEach(function (node) {
      var saved = origText.get(node);
      if (!es) { if (saved != null) { node.nodeValue = saved; origText.delete(node); } return; }
      var raw = saved != null ? saved : node.nodeValue;
      var hit = ES[collapse(raw)];
      if (hit == null) return;
      if (saved == null) origText.set(node, raw);
      var lead = (raw.match(/^\s*/) || [""])[0], trail = (raw.match(/\s*$/) || [""])[0];
      node.nodeValue = lead + hit + trail;
    });

    document.querySelectorAll("[aria-label],[placeholder],[alt],[data-alt]").forEach(function (el) {
      if (skipped(el)) return;
      var store = origAttr.get(el) || {};
      ATTRS.forEach(function (a) {
        if (!el.hasAttribute(a)) return;
        var cur = el.getAttribute(a);
        var base = Object.prototype.hasOwnProperty.call(store, a) ? store[a] : cur;
        if (!es) { if (Object.prototype.hasOwnProperty.call(store, a)) { el.setAttribute(a, store[a]); delete store[a]; } return; }
        var hit = ES_ATTR[collapse(base)];
        if (hit == null) return;
        if (!Object.prototype.hasOwnProperty.call(store, a)) store[a] = cur;
        el.setAttribute(a, hit);
      });
      origAttr.set(el, store);
    });

    if (EN_TITLE == null) EN_TITLE = document.title;
    document.title = es ? ES_TITLE : EN_TITLE;
    var meta = document.querySelector('meta[name="description"]');
    if (meta) {
      if (!meta.hasAttribute("data-en")) meta.setAttribute("data-en", meta.getAttribute("content"));
      meta.setAttribute("content", es ? ES_DESC : meta.getAttribute("data-en"));
    }
  }

  function paintToggle() {
    document.querySelectorAll(".lang [data-lang]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-lang") === lang ? "true" : "false");
    });
  }

  function apply(toLang, fire) {
    lang = toLang === "es" ? "es" : "en";
    document.documentElement.setAttribute("lang", lang);
    applyDom(lang);
    paintToggle();
    if (fire) {
      listeners.forEach(function (fn) { try { fn(lang); } catch (e) {} });
      try { document.dispatchEvent(new CustomEvent("pclangchange", { detail: { lang: lang } })); } catch (e) {}
    }
  }

  function t(key, vars) {
    var s = (UI[lang] && UI[lang][key] != null) ? UI[lang][key] : (UI.en[key] != null ? UI.en[key] : key);
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split("{" + k + "}").join(vars[k]); });
    return s;
  }

  /* Turn a validation or server message into the current language. Unknown messages become a generic line. */
  function errorText(msg) {
    msg = String(msg || "");
    if (lang !== "es") return msg;
    var parts = msg.match(/[^.!?]+[.!?]+/g) || [msg];
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var hit = ERR_ES[parts[i].trim()];
      if (!hit) return t("formFail");
      out.push(hit);
    }
    return out.length ? out.join(" ") : t("formFail");
  }

  function set(next, remember) {
    if (next !== "es" && next !== "en") return;
    if (remember) writeStored(next);
    if (next === lang && !remember) return;
    apply(next, true);
  }

  var api = {
    lang: function () { return lang; },
    isEs: function () { return lang === "es"; },
    set: function (l) { set(l, true); },
    t: t,
    errorText: errorText,
    onChange: function (fn) { listeners.push(fn); },
    reapply: function () { applyDom(lang); },
    PHONE: PHONE
  };
  window.PCLang = api;

  // Pick the starting language: saved choice, else the browser language, else English.
  var start = readStored() || (browserWantsSpanish() ? "es" : "en");
  apply(start, false);

  // Toggle buttons
  document.querySelectorAll(".lang [data-lang]").forEach(function (b) {
    b.addEventListener("click", function () { set(b.getAttribute("data-lang"), true); });
  });

  // Scripts that add images or videos later (photo slots) get translated too.
  window.addEventListener("load", function () { if (lang === "es") applyDom("es"); });
})();

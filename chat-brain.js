/* PerformCore chat brain: a shared layer in front of the English and Spanish rule engines
   (bot.js, bot-es.js). It reads the customer's message into slots (what kind of job,
   which windows, which vehicle, the goal), answers the first reply to "What are you
   looking to get tinted?" with an acknowledgment, one fact and the next question, and
   offers the name and number step after two answers. It also answers questions asked in
   the middle of the intake before re-asking, handles complaints, fixes common typos and
   replaces the dead-end fallback with the phone number and the free quote form.
   Facts come only from chat-kb.js. No network calls. The only storage is a local list of
   questions the chat could not answer, kept in this browser's localStorage. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./chat-kb.js"));
  else root.PCChatBrain = factory(root.PCChatKB);
})(typeof self !== "undefined" ? self : this, function (K) {
  "use strict";

  var LOG_KEY = "pc_chat_unanswered_v1";
  var LOG_MAX = 100;

  // ---------- Text helpers ----------
  function norm(s) {
    return " " + String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[\u2019'`]/g, "").replace(/([a-z0-9])-(?=[a-z0-9])/g, "$1")
      .replace(/[^a-z0-9% ]+/g, " ").replace(/\s+/g, " ").trim() + " ";
  }
  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev = [], cur, i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i];
      var best = i;
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < best) best = cur[j];
      }
      if (best > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }
  // Real words that sit one letter away from a shop word; never "fix" these.
  var KEEP = { quite: 1, remote: 1, trunk: 1, carry: 1, civil: 1, prime: 1, pride: 1, prize: 1, quota: 1, track: 1, tracks: 1, trick: 1,
    tinder: 1, winder: 1, widow: 1, horse: 1, mouse: 1, hourse: 0, tainted: 1, prices: 0, there: 1, where: 1, three: 1, legit: 1, local: 1, vocal: 1, legacy: 1 };
  var VOCAB = K.VOCAB.slice();
  function fixWord(w) {
    var low = w.toLowerCase();
    if (K.TYPOS[low]) return K.TYPOS[low];
    if (low.length < 5 || !/^[a-z]+$/.test(low) || KEEP[low] || VOCAB.indexOf(low) >= 0) return w;
    var max = low.length >= 8 ? 2 : 1, best = null, bestD = max + 1;
    for (var i = 0; i < VOCAB.length; i++) {
      var v = VOCAB[i];
      if (v[0] !== low[0]) continue;
      var d = lev(low, v, max);
      if (d < bestD) { bestD = d; best = v; }
    }
    return best && bestD <= max ? best : w;
  }
  function fixTypos(raw) {
    return String(raw || "").replace(/[A-Za-z\u00C0-\u017F]+/g, function (w) { return fixWord(w); });
  }
  function redact(s) {
    return String(s || "").replace(/\S+@\S+/g, "[email]").replace(/(\+?\d[\d\s().-]{6,}\d)/g, "[number]").slice(0, 200);
  }

  // ---------- Patterns (English and Spanish together) ----------
  function rx(s) { return new RegExp("\\b(" + s + ")\\b"); }
  var RX = {
    mar: rx("boats?|marine|yachts?|vessels?|pontoon|center console|centre console|sportfish\\w*|cabin cruiser|catamaran|sailboat|ferry|skiff|bowrider|bow rider|botes?|lanchas?|yates?|barcos?|velero|embarcacion|marino"),
    res: rx("house|houses|home|homes|condo|condos|condominium|apartment|villa|lanai|sliding( glass)? doors?|sliders?|living room|family room|bedrooms?|kitchen|bathroom|skylights?|french doors|townhouse|townhome|residential|residence|new construction|new build|nursery|casa|casas|hogar|condominio|apartamento|depa|sala|recamara|habitacion|cuarto|cocina|bano|puertas? corredizas?|tragaluz|residencial"),
    com: rx("office|offices|storefronts?|store front|stores?|restaurants?|gym|plaza|commercial|business|businesses|buildings?|salon|clinic|warehouse|dealership|church|school|hotel|retail|lobby|tenants?|bank|showroom|oficinas?|negocios?|tiendas?|local comercial|mi local|restaurante|gimnasio|comercial|edificios?|clinica|bodega|iglesia|escuela|consultorio|vitrinas?"),
    ws: rx("windshields?|windscreens?|parabrisas?"),
    strip: rx("sun ?strip|visor( strip)?|eyebrow|brow strip|windshield strip|franja|visera|ceja"),
    fronts: rx("fronts|front (two|2|windows?|doors?|sides?|side windows?|glass)|(two|2) front( windows| doors)?|driver and passenger|(two|2)[- ]?doors?|ventanas de (enfrente|adelante)|(dos|2) puertas|vidrios (de )?(enfrente|adelante)|vidrios delanteros|(ventanas|puertas) delanteras|(las|los) (dos )?de (enfrente|adelante)|delanteras|delanteros|de enfrente"),
    rear: rx("back (window|windows|glass|windshield)|rear (window|windows|glass|windshield)|rears|back half|ventana de atras|vidrio de atras|medallon|vidrio trasero|ventanas? traseras?|de atras"),
    full: rx("full (tint|car|vehicle|job|set|truck|suv|thing)|whole (car|truck|suv|vehicle|thing|ride|van)|all (the |my |of the )?(windows|glass|windos)|all around|all the way around|every window|everything|entire (car|vehicle|truck|suv)|all of (it|them)|sides and (back|rear)|completo|completa|todo el (carro|coche|vehiculo|auto|camion)|toda la (camioneta|troca)|todas las ventanas|todos los vidrios"),
    fullWord: /\bfull\b(?! size)/,
    removal: rx("remov\\w*|take (it |them |the tint |the old tint |my tint |the film )?off|taken off|took off|strip (off|it|the old)|old tint|old film|peeling|bubbl\\w*|purple|quitar\\w*|quiten|remover|retirar|polarizado viejo|pelicula vieja|tinte viejo|burbujas|morado"),
    sides: rx("side windows|the sides|sides|back doors|rear doors|ventanas de los lados|laterales|puertas de atras"),
    boatInfo: /\b(\d{2,3} ?(ft|foot|feet|pies)|center console|centre console|pontoon|yacht|sportfish\w*|catamaran|sailboat|bowrider|bow rider|cabin cruiser|skiff|yate|velero|catamaran)\b/,
    reflective: rx("reflective|reflecting|mirror|mirrored|one way|one-way|reflectiva|reflejante|espejo|polarizado de espejo"),
    curtains: rx("curtains?|canvas|isinglass|enclosure|eisenglass|cortinas?|lona"),
    compare: rx("more|less|cheaper|pricier|expensive|difference|vs|versus|than|mas caro|mas barato|diferencia"),
    why: rx("why (should i )?(pick|choose|go with|use|hire) (you|performcore)|what makes you (different|better)|over the other|better than|por que (ustedes|elegirlos|escogerlos)"),
    about: rx("who is sean|who are you guys|how long have you been|years in business|how many years|been in business|quien es sean|cuantos anos"),
    sunroof: rx("sunroof|moonroof|glass roof|panoramic( roof)?|quemacocos|techo panoramico|techo de vidrio"),
    autoWord: rx("car|cars|truck|trucks|suv|suvs|vehicle|vehicles|sedan|coupe|minivan|van|pickup|jeep|crossover|convertible|hatchback|rv|motorhome|camper|auto|autos|carro|carros|coche|coches|camioneta|camionetas|troca|trocas|troque|camion|vehiculo|vehiculos|automovil"),
    heat: rx("heat|hot|cool|cooler|cooling|sun|ac|energy|electric bill|calor|caliente|fresco|sol"),
    privacy: rx("privacy|private|see in|see inside|neighbors|privacidad|vecinos"),
    glare: rx("glare|bright|tv|screens?|reflejo|brillo|resplandor"),
    uv: rx("uv|fading|fade|furniture|floors|decoloracion|muebles|pisos"),
    dark: /\b(dark|darker|limo|blacked out|black out|as dark as|oscur[oa]s?)\b|\b\d{1,2} ?(%|percent|por ciento)/,
    pct: /\b(\d{1,2}) ?(%|percent|por ciento)/,
    unsure: rx("not sure|unsure|dont know|no idea|recommend|suggest|what do you (think|suggest)|help me (choose|decide|pick)|no se|no estoy segur[oa]|recomiendas|recomienda|sugieres"),
    generic: /^ (tint|tints|tinting|window tint|window tinting|windows|window|film|window film|tint please|i want tint|i need tint|i want tinting|i need tinting|i want to tint|get tint|polarizado|polarizar|quiero polarizar|ventanas|vidrios|pelicula|todo|everything|the windows|my windows|some windows|idk|dunno|no clue|i dont know|help|i need help|need help|can you help|can you help me|help me|necesito ayuda|ayuda|ayudame) $/,
    two: rx("(two|2|both|couple|three|3) (cars|vehicles|trucks|suvs)|both (of )?(our|my) (cars|vehicles|trucks|suvs)|our (two|2) (cars|vehicles|trucks|suvs)|wifes car|husbands car|and mine|both cars|dos (carros|coches|vehiculos|camionetas|trocas)|los dos carros"),
    question: /^\s*(how|what|whats|do|does|did|can|could|is|are|will|would|why|when|where|which|should|any|cuanto|cuanta|cuantos|que|como|puedo|pueden|puede|tienen|hacen|es|son|cual|cuales|donde|cuando|aceptan|dan|ofrecen|trabajan)\b/,
    law: rx("legal|illegal|law|laws|ticket|tickets|allowed|florida|limits?|vlt|ley|leyes|legales?|permitido|multa"),
    serviceQ: /^\s*(do|can|will|does) (you|yall|y all|u|your team|performcore)( guys)? (do|tint|work on|service|handle|install|film|offer)\b|^\s*(hacen|pueden polarizar|polarizan|trabajan con|trabajan en)\b/,
    priceQ: rx("how much|price|prices|pricing|cost|costs|quote|estimate|rates?|charge|cuanto (cuesta|cobran|sale|es|por|vale)|precio|precios|costo|cotizacion"),
    yesno: /^ (yes|yeah|yep|yup|sure|ok|okay|no|nope|nah|si|claro|vale|dale|no gracias) $/,
    // topics
    complaint: rx("not happy|unhappy|disappointed|refund|rip ?off|ripped off|complain\\w*|scam|bad job|messed up|ruined|scratched my|damaged my|nobody called|no one called|never called (me )?back|didnt call|never showed|no show|lawyer|bbb|who do i talk to|speak (to|with) (a manager|the owner|someone in charge)|talk to (a manager|the owner)|no estoy content[oa]|mal trabajo|queja|reembolso|estafa|danaron|rayaron|nadie me (llamo|contesto)|con quien hablo"),
    complaintWeak: rx("terrible|horrible|worst|angry|pissed|upset|unacceptable|garbage|awful|molest[oa]|enojad[oa]|pesimo"),
    defect: rx("bubbl\\w*|peel\\w*|lifting|coming off|falling off|fell off|despeg\\w*|burbuj\\w*|se esta cayendo"),
    yourWork: rx("you guys|yall|you did|you put|you installed|you tinted|your guys|your (work|job|service|install|installer|team|crew)|installed|just got|got it tinted|got my car tinted|last week|last month|after the install|my last tint|me hicieron|me pusieron|ustedes|instalaron|polarizaron"),
    oldTint: rx("old|viejo|vieja|previous|someone else|otro taller"),
    dealer: rx("dealer (price|prices|pricing|rate|rates)|wholesale|i own a (detail |body |car |tint )?shop|my (detail|body) shop|my dealership|shop account|detailer|precio de mayoreo|mi taller"),
    hours: rx("hours|are you open|open (today|tomorrow|on|now|saturday|sunday|weekends?|late)|what time (do|are) you|closed on|weekends?|horario|abren|abierto|cierran|fin de semana|sabados?|domingos?"),
    duration: rx("how long (does|will|would|is|to|it)|how many hours|take all day|takes? (long|all day)|turnaround|wait (for it|while)|while i wait|cuanto (tiempo|tarda|se tarda|demora)|cuantas horas|se tardan"),
    cure: rx("cure|curing|roll (my |the )?windows? down|roll (them |it )?down|put (my |the )?windows? down|windows down|wash (the |my )?car|clean (the |my )?windows|haze|hazy|water (bubbles|pockets)|curado|curar|bajar (las )?ventanas|bajar los vidrios|bajarlas|lavar"),
    brands: rx("brands?|xpel|llumar|3m|suntek|madico|huper|what film|which film|kind of film|type of film|types of film|film do you (use|carry)|ceramic|carbon|nano|dyed|metallized|marca|marcas|ceramica|ceramico|que pelicula|tipo de pelicula"),
    brandNames: rx("xpel|llumar|3m|suntek|madico|huper"),
    heatQ: rx("how much (heat|hotter|cooler)|heat rejection|reject\\w* (the )?heat|block\\w* (the )?heat|(cut|cuts|reduce|reduces|keep|keeps) (the )?heat|does (it|tint|film|ceramic|window film) (really )?(help|work|block|cut|keep|make)|how (much )?cooler|cuanto calor|(bloquea|rechaza|quita|reduce|baja) (el )?calor|si funciona"),
    payment: rx("payment|payments|pay (with|by|in|for|cash|card)|how (do|can) i pay|do you take|accept|deposit|down payment|financing|finance|cash|credit cards?|debit|zelle|venmo|cash ?app|paypal|apple pay|pago|pagos|pagar|deposito|anticipo|enganche|financiamiento|efectivo|tarjeta|aceptan"),
    sameDay: rx("today|tonight|right now|this afternoon|asap|same day|sameday|tomorrow|this week|this weekend|soonest|next available|how soon|squeeze (me )?in|hoy|ahorita|ahora mismo|manana|esta semana|lo antes posible"),
    mobile: rx("mobile|come to (me|my|you)|at my (house|home|work|office|job|place)|you come (to|out)|do you come|drive to me|do you travel|drop (it |my car |the car |my truck )?off|where do i (bring|take|drop)|bring (it|my car|the car|my truck) (in|to you|by)|a domicilio|vienen a|van a mi|movil|llevar el carro|dejar el carro|ustedes vienen"),
    location: rx("address|located|location|where are you|where is your (shop|store)|your shop|direccion|ubicacion|donde estan"),
    insurance: rx("insured|licensed|license|bonded|liability|asegurad[oa]s?|licencia"),
    other: rx("ppf|paint protection|clear bra|wrap|wraps|vinyl|ceramic coating|coating|headlights?|tail ?lights?|detailing|chrome delete|vinil|recubrimiento ceramico"),
    discount: rx("discount|discounts|deal|cheaper|best price|do better|price match|coupon|military|senior|descuento|mas barato|oferta"),
    photos: rx("photos|pictures|pics|examples|portfolio|see your work|instagram|reviews|fotos|ejemplos|resenas"),
    ballpark: rx("ballpark|rough (price|idea|number|estimate)|just give me a (number|price)|average price|price range|starting at|starts at|precio aproximado|mas o menos"),
    lifetime: rx("lifetime|for life|forever|manufacturer|film warranty|\\d+ ?(years?|yr|anos)|(one|two|three|five|ten) years?|how long (is|does) (the |your )?(warranty|guarantee)|de por vida|fabricante|cuanto dura la garantia"),
    warranty: rx("warranty|warranties|guarantee|guaranteed|garantia|garantias|garantizado"),
    callMe: rx("call me|text me|someone call|book|schedule|appointment|llamame|agendar|cita")
  };
  var VEH = K.VEHICLES.map(function (v) { return { re: new RegExp("\\b(" + v[0] + ")\\b"), label: v[1], cls: v[2] }; });
  var MAKE_RE = new RegExp("\\b(" + K.MAKES.join("|") + ")\\b");
  var CLS = K.CLASSES.map(function (c) { return { re: new RegExp("\\b(" + c[0] + ")\\b"), en: c[1], es: c[2], cls: c[3] }; });

  function cap(s) { return s.replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); }); }
  function findVehicle(t) {
    for (var i = 0; i < VEH.length; i++) {
      var m = t.match(VEH[i].re);
      if (m) {
        var label = VEH[i].label.replace(/\$(\d)/g, function (_, n) { var x = m[0].match(VEH[i].re); return (x && x[+n + 1] ? x[+n + 1] : "").toUpperCase(); });
        label = label.replace(/\b(SILVERADO|SIERRA|RAM)\b/, function (w) { return cap(w.toLowerCase()); }).replace(/\s+/g, " ").trim();
        return { label: label, cls: VEH[i].cls };
      }
    }
    var mk = t.match(MAKE_RE);
    if (mk) {
      // make plus the next word as the model, e.g. "kia carnival"
      var after = t.slice(t.indexOf(mk[0]) + mk[0].length).trim().split(" ")[0] || "";
      var stop = /^(and|with|for|to|that|it|please|y|con|para|el|la|de|car|truck|suv|carro|windows?|tint|polarizado)$/;
      var lab = cap(mk[0]) + (after && !stop.test(after) && !/^\d{1,2}%?$/.test(after) ? " " + cap(after) : "");
      lab = lab.replace(/^Mclaren\b/, "McLaren").replace(/^Vw\b/, "VW").replace(/^Bmw\b/, "BMW").replace(/^Gmc\b/, "GMC").replace(/^Chevrolet\b/, "Chevy");
      return { label: lab, cls: "car", makeOnly: true };
    }
    return null;
  }
  function findClass(t, lang) {
    var cleaned = t.replace(/ van a /g, " ir a ");
    for (var i = 0; i < CLS.length; i++) if (CLS[i].re.test(cleaned)) return { label: lang === "es" ? CLS[i].es : CLS[i].en, cls: CLS[i].cls };
    return null;
  }
  function findTown(t) {
    var lists = [["lee", K.TOWNS.lee], ["collier", K.TOWNS.collier]];
    for (var i = 0; i < lists.length; i++) for (var j = 0; j < lists[i][1].length; j++) {
      if (t.indexOf(" " + lists[i][1][j] + " ") >= 0) return { name: cap(lists[i][1][j]).replace(/^Ft\b/, "Fort"), county: lists[i][0] === "lee" ? "Lee" : "Collier" };
    }
    return null;
  }

  function parse(raw, lang) {
    var t = norm(raw);
    var t2 = t.replace(/ (building|build|building out) (a|my|our) (new )?(home|house) /, " new construction ").replace(/ home office /, " home ");
    var p = { t: t, t2: t2, raw: String(raw || "").trim(), words: t.trim() ? t.trim().split(" ").length : 0 };
    p.q = /\?/.test(p.raw) || RX.question.test(t);
    p.mar = RX.mar.test(t2);
    p.res = RX.res.test(t2);
    p.com = RX.com.test(t2) && !/ business hours /.test(t2);
    if (p.res && p.com) { if (/\b(commercial|business|negocio|oficina|office|storefront|restaurant|edificio comercial)\b/.test(t2)) p.res = false; else p.com = false; }
    p.scopes = [];
    p.ws = RX.ws.test(t);
    if (RX.strip.test(t) || (p.ws && /\bstrip\b/.test(t))) p.scopes.push("strip");
    if (RX.removal.test(t)) p.scopes.push("removal");
    if (RX.full.test(t) || RX.fullWord.test(t) || (p.words <= 2 && /^ (todo|everything|todo el carro) $/.test(t))) p.scopes.push("full");
    if (RX.fronts.test(t)) p.scopes.push("fronts");
    if (RX.rear.test(t)) p.scopes.push("rear");
    if (RX.sunroof.test(t)) p.scopes.push("sunroof");
    if (RX.sides.test(t) && p.scopes.indexOf("full") < 0) p.scopes.push("sides");
    if (p.ws && p.scopes.indexOf("strip") < 0) p.scopes.push("ws");
    var y = p.raw.match(/\b((?:19|20)\d{2})\b/);
    p.year = y ? y[1] : null;
    p.veh = p.mar ? null : findVehicle(t);
    p.cls = p.mar ? null : findClass(t, lang);
    p.classCount = CLS.filter(function (c) { return c.cls !== "car" || /\b(sedan|coupe)\b/.test(t); }).filter(function (c) { return c.re.test(t); }).length;
    if (p.veh && p.veh.makeOnly && p.cls && p.cls.cls !== "car") p.veh.label += " " + p.cls.label;
    p.autoWord = RX.autoWord.test(t.replace(/ van a /g, " ir a "));
    p.two = RX.two.test(t);
    p.goal = RX.heat.test(t) ? "heat" : RX.privacy.test(t) ? "privacy" : RX.glare.test(t) ? "glare" : RX.uv.test(t) ? "uv" : null;
    p.dark = RX.dark.test(t);
    var pc = t.match(RX.pct); p.pct = pc ? pc[1] + "%" : null;
    p.unsure = RX.unsure.test(t);
    p.generic = RX.generic.test(t);
    p.town = findTown(t);
    p.law = RX.law.test(t) || (p.q && !!p.pct);
    p.serviceQ = RX.serviceQ.test(t);
    p.priceQ = RX.priceQ.test(t);
    p.auto = !p.mar && !p.res && !p.com && (!!p.veh || !!p.cls || p.autoWord || p.two || p.scopes.length > 0);
    if (p.res || p.com || p.mar) p.scopes = p.scopes.filter(function (s) { return s === "ws" && p.mar; });
    p.div = p.mar ? "mar" : p.res ? "res" : p.com ? "com" : p.auto ? "auto" : null;
    p.slots = !!(p.div || p.scopes.length || p.veh || p.two);
    return p;
  }

  function homeKey(t) {
    if (/\b(sliding|sliders?|corrediza|corredizas)\b/.test(t)) return "sliding";
    if (/\b(living room|family room|sala)\b/.test(t)) return "living";
    if (/\b(bedrooms?|nursery|recamara|habitacion|cuarto)\b/.test(t)) return "bedroom";
    if (/\b(kitchen|cocina)\b/.test(t)) return "kitchen";
    if (/\b(condo|condos|condominium|condominio|apartment|apartamento)\b/.test(t)) return "condo";
    if (/\b(new construction|new build)\b/.test(t)) return "newbuild";
    if (/\blanai\b/.test(t)) return "lanai";
    if (/\b(skylights?|tragaluz)\b/.test(t)) return "skylight";
    return "home";
  }
  function comKey(t) {
    if (/\b(office|offices|oficinas?|consultorio)\b/.test(t)) return "office";
    if (/\b(storefronts?|store front|vitrinas?|tiendas?|stores?)\b/.test(t)) return "storefront";
    if (/\b(restaurants?|restaurante)\b/.test(t)) return "restaurant";
    if (/\b(gym|gimnasio)\b/.test(t)) return "gym";
    if (/\b(buildings?|edificios?|commercial|comercial)\b/.test(t)) return "building";
    return "business";
  }

  // ---------- Unanswered-question log (this browser only; nothing is sent) ----------
  function store() { try { return (typeof localStorage !== "undefined" && localStorage) ? localStorage : null; } catch (e) { return null; } }
  function logUnanswered(raw, lang) {
    var s = store(); if (!s) return;
    try {
      var list = JSON.parse(s.getItem(LOG_KEY) || "[]");
      if (!Array.isArray(list)) list = [];
      list.push({ at: new Date().toISOString(), lang: lang, q: redact(raw) });
      if (list.length > LOG_MAX) list = list.slice(-LOG_MAX);
      s.setItem(LOG_KEY, JSON.stringify(list));
    } catch (e) { /* storage full or blocked: skip */ }
  }
  function readLog() { var s = store(); if (!s) return []; try { return JSON.parse(s.getItem(LOG_KEY) || "[]"); } catch (e) { return []; } }
  function clearLog() { var s = store(); if (s) try { s.removeItem(LOG_KEY); } catch (e) {} }

  // ---------- The wrapper ----------
  function wrap(base, lang) {
    var S = K[lang] || K.en;
    var ctx = base.state;
    var B = { turns: 0, answers: 0, pend: null, div: null, scope: [], model: null, cls: null, clsLabel: null, year: null, goal: null,
      town: null, boat: null, two: false, twoDone: false, key: null, facts: {}, complaint: false, offered: false };

    function out(parts, quick, extra) {
      var list = [];
      for (var i = 0; i < parts.length; i++) if (parts[i] && String(parts[i]).trim()) list.push(String(parts[i]).trim());
      var r = { text: list.join("\n\n"), messages: list, quick: quick || [] };
      if (extra) for (var k in extra) r[k] = extra[k];
      return r;
    }
    function touch(x) { if (ctx.topics.indexOf(x) < 0) ctx.topics.push(x); }

    function vehicleLabel() {
      var v = B.model || B.clsLabel;
      if (!v) return null;
      return (B.year ? B.year + " " : "") + v;
    }
    function jobLabel() {
      var map = { full: "full vehicle", fronts: "front doors", rear: "back glass", sides: "side windows", removal: "old-tint removal", strip: "windshield strip", sunroof: "glass roof", ws: "full windshield" };
      return B.scope.map(function (s) { return map[s] || s; }).join(", ") || null;
    }
    function sync() {
      ctx.svc = B.div || ctx.svc;
      ctx.awaiting = null;
      if (B.div === "auto") {
        var v = vehicleLabel();
        if (B.two && B.twoText) v = B.twoText;
        if (v) ctx.vehicle = v;
        if (B.year && B.model) ctx.ymm = B.year + " " + B.model;
        var j = jobLabel(); if (j) ctx.job = j;
        if (B.scope.indexOf("removal") >= 0) ctx.existingTint = "yes";
        if (B.pct) ctx.shade = B.pct;
      } else if (B.div === "res" || B.div === "com") {
        var bits = [S === K.es ? (B.key ? K.en[B.div === "res" ? "homeAck" : "comAck"][B.key] : "") : (B.key ? S[B.div === "res" ? "homeAck" : "comAck"][B.key] : "")];
        if (B.goal) bits.push("goal: " + B.goal);
        if (B.town) bits.push("town: " + B.town);
        ctx.job = bits.filter(Boolean).join("; ") || null;
      } else if (B.div === "mar") {
        ctx.job = "boat" + (B.boat ? ": " + B.boat : "") + (B.scope.indexOf("ws") >= 0 ? " (windshield)" : "");
      }
    }
    function absorb(p) {
      if (p.div && p.div !== B.div) {
        if (B.div) { B.scope = []; B.goal = null; B.key = null; }
        B.div = p.div;
      }
      if (p.div === "res") B.key = homeKey(p.t2 || p.t);
      if (p.div === "com") B.key = comKey(p.t);
      p.scopes.forEach(function (s) { if (B.scope.indexOf(s) < 0) B.scope.push(s); });
      if (p.veh && !p.veh.makeOnly) { B.model = p.veh.label; B.makeOnlyModel = false; }
      else if (p.veh && !B.model) { B.model = p.veh.label; B.makeOnlyModel = true; }
      if (p.cls && p.cls.cls !== "car") B.makeOnlyModel = false;
      if (p.cls && /\b(sedan|coupe|convertible|hatchback|sedán|coupé)\b/.test(norm(p.cls.label || ""))) B.makeOnlyModel = false;
      if (p.veh && p.veh.cls && (!B.cls || (B.cls === "car" && !p.veh.makeOnly) || (!p.veh.makeOnly && B.clsFromMakeOnly))) { B.cls = p.veh.cls; B.clsFromMakeOnly = !!p.veh.makeOnly; }
      if (p.cls && !B.clsLabel && !(p.veh && !p.veh.makeOnly)) { B.clsLabel = p.cls.label; B.cls = B.cls || p.cls.cls; }
      if (LUX_RE.test(p.t)) B.luxury = true;
      if (p.veh) B.vehHist = ((B.vehHist || "") + " " + p.t).trim();
      if (p.year) B.year = p.year;
      if (p.goal) B.goal = p.goal;
      if (p.pct) B.pct = p.pct;
      if (p.two) B.two = true;
      if (p.town) B.town = p.town.name;
      if (p.div === "auto" || p.div === "mar") touch(p.div === "auto" ? "automotive" : "marine");
      if (p.div === "res") touch("residential");
      if (p.div === "com") touch("commercial");
      sync();
    }

    function pendingQuestion() {
      if (ctx.lead) return ctx.lead.step === "phone" ? S.intakeAsk.phone : S.ask.name;
      if (B.pend) return pendText(B.pend);
      if (ctx.ask && S.intakeAsk[ctx.ask]) return S.intakeAsk[ctx.ask];
      return null;
    }
    function pendText(k) {
      if (k === "qflow") return qPrompt().question;
      return { vehicle: S.ask.ymm, scope: S.ask.scope, div: S.ask.div, goalHome: S.ask.goalHome, goalCom: S.ask.goalCom, town: S.ask.town, boat: S.ask.boat, two: S.ask.two }[k] || null;
    }
    function pendChips(k) {
      if (k === "qflow") return qPrompt().quick;
      return k === "scope" ? S.scopeChips : (k === "goalHome" || k === "goalCom") ? S.goalChips : k === "div" ? S.greetChips : [];
    }
    function withReask(parts, quick) {
      var q = pendingQuestion();
      if (q && parts.join(" ").indexOf(q) < 0) parts.push(S.ask.back + q.charAt(0).toLowerCase() + q.slice(1));
      return out(parts, quick || (B.pend ? pendChips(B.pend) : []));
    }

    function leadOffer(parts) {
      var haveVeh = B.div !== "auto" || B.model || ctx.ymm || B.two;
      var filmJob = B.scope.some(function (s) { return s === "full" || s === "fronts" || s === "ws" || s === "rear" || s === "sides" || s === "sunroof"; });
      // Vehicles: start with standard film, then offer ceramic by the problem it fixes (once per chat). Strip-only and removal-only stay on their own prices.
      if (B.div === "auto" && !B.facts.heatAuto && !B.facts.ceramic && B.scope.indexOf("removal") < 0 && (filmJob || !B.scope.length)) { B.facts.ceramic = 1; parts.push(B.luxuryWs ? S.fact.ceramic : ceramicLine()); }
      // $50 booking deposit holds an auto tint slot only. Home, business, and boat visits do not get it.
      if (B.div === "auto" && !B.facts.deposit && S.topic.deposit) { B.facts.deposit = 1; parts.push(S.topic.deposit); }
      parts.push(haveVeh ? S.leadOffer : S.leadOfferVeh);
      parts.push(S.ask.name);
      ctx.lead = { step: "name" };
      ctx.offered = false; ctx.ask = null;
      B.offered = true; B.pend = null;
      touch("lead offered");
      return out(parts, []);
    }

    function ackAuto() {
      if (B.two) return S.two;
      var order = ["full", "fronts", "rear", "sides", "removal", "strip", "sunroof"];
      var main = null;
      for (var i = 0; i < order.length; i++) if (B.scope.indexOf(order[i]) >= 0) { main = order[i]; break; }
      var v = vehicleLabel();
      var g = S.got;
      if (main && v) return S.scope[main] + S.on + v + ", " + g;
      if (main) return S.scope[main] + ", " + g;
      if (v) return S.your + v + ", " + g;
      return lang === "es" ? "Sí, hacemos carros, trocas y SUVs." : "Yep, we do cars, trucks and SUVs.";
    }
    function factOnce(key) { if (B.facts[key]) return null; B.facts[key] = 1; return S.fact[key]; }


    // Retail "starting at" prices (Option 1, Dec 17, 2026). Numbers live in chat-kb.js.
    var LARGE_RE = rx("suburban|expedition|tahoe|yukon|escalade|sequoia|navigator|armada|wagoneer|grand wagoneer|land cruiser|qx80");

    // Exotic / high-end luxury list lives in chat-kb.js (LUXURY). Remembered for the whole chat.
    var LUX_RE = new RegExp("(^|\\s)(" + (K.LUXURY || ["ferrari"]).join("|") + ")(\\s|$)");
    function luxuryText() {
      var from = K.LUXURY_FROM || "";
      if (!from) return S.fact.luxury;
      var tax = S.fact.tax ? " " + S.fact.tax : "";
      return lang === "es" ? "Los vehículos exóticos y de lujo son desde " + from + ". Sean te da el precio exacto en una cotización gratis." + tax
                           : "Exotic and luxury vehicles are from " + from + ". Sean gives you the exact price on a free quote." + tax;
    }

    // Premium brands (BMW, Mercedes, Audi, Lexus): sedans/coupes PREMIUM_SEDAN; SUVs use the standard SUV price; large use the standard large price.
    var PREM_RE = new RegExp("(^|\\s)(" + (K.PREMIUM_MAKES || ["bmw"]).join("|") + ")(\\s|$)");
    var PREM_LARGE_RE = new RegExp("(^|\\s)(" + (K.PREMIUM_LARGE || ["x7"]).join("|") + ")(\\s|$)");
    function premiumBody() {
      // returns "sedan" | "suv" | "large" | "unknown" for premium-brand vehicles
      var m = norm(B.model || "") + " " + (B.vehHist || ""), c = norm(B.clsLabel || "");
      var label = m + " " + c;
      if (!PREM_RE.test(m) && !PREM_RE.test(c)) return null;
      if (B.cls === "van" || LARGE_RE.test(label) || PREM_LARGE_RE.test(label)) return "large";
      if (B.cls === "suv" || B.cls === "truck" || B.cls === "hd" || /\b(suv|camioneta|crossover)\b/.test(c)) return "suv";
      if (/\b(sedan|coupe|convertible|hatchback)\b/.test(c)) return "sedan";
      if (!B.makeOnlyModel && m && !/^ ?(bmw|mercedes|mercedes benz|benz|audi|lexus) ?$/.test(m)) return "sedan";
      return "unknown";
    }
    function premiumMake() {
      var t = norm((B.model || "") + " " + (B.vehHist || "") + " " + (B.clsLabel || ""));
      if (/\bbmw\b/.test(t)) return "BMW";
      if (/\b(mercedes|benz)\b/.test(t)) return "Mercedes";
      if (/\baudi\b/.test(t)) return "Audi";
      if (/\blexus\b/.test(t)) return "Lexus";
      return "BMW, Mercedes, Audi and Lexus";
    }
    function taxTail() { return S.fact.tax ? " " + S.fact.tax : ""; }
    function premiumSedanText() {
      var price = K.PREMIUM_SEDAN, mk = premiumMake();
      if (lang === "es") {
        mk = mk.replace(" and ", " y ");
        return "El precio va según el tamaño del vehículo: el polarizado completo de un sedán o coupé " + mk + " empieza en " + price + "." + taxTail();
      }
      return "Price goes by vehicle size: full tint on " + (/^A/.test(mk) ? "an " : "a ") + mk + " sedan or coupe starts at " + price + "." + taxTail();
    }
    function premiumUnknownText() {
      var price = K.PREMIUM_SEDAN, mk = premiumMake();
      var suv = (K.STANDARD && K.STANDARD.suv) || "";
      var large = (K.STANDARD && K.STANDARD.large) || "";
      return lang === "es" ? "El precio va según el tamaño del vehículo: los sedanes " + mk.replace(" and ", " y ") + " empiezan en " + price + ", las SUV en " + suv + " y las SUV grandes o vans en " + large + "." + taxTail()
                           : "Price goes by vehicle size: " + mk + " sedans start at " + price + ", SUVs at " + suv + ", and large SUVs or vans at " + large + "." + taxTail();
    }

    function autoPriceText() {
      var sc = B.scope;
      if (B.luxury && sc.indexOf("fronts") >= 0 && sc.indexOf("full") < 0) {
        // Luxury front windows / 2-door: range from chat-kb.js (LUXURY_FRONTS). Leave low "" for the old no-number line.
        B.facts.auto = 1; B.facts.luxurySaid = 1;
        var lf = K.LUXURY_FRONTS || {};
        if (!lf.low || !lf.high) return lang === "es" ? "En vehículos exóticos y de lujo, las ventanas de enfrente tienen un precio más alto; Sean te da el precio exacto en una cotización gratis."
                                                     : "On exotic and luxury vehicles, the front windows are priced higher; Sean gives you the exact price on a free quote.";
        B.cerKey = "luxuryFronts";
        return lang === "es" ? "En vehículos exóticos y de lujo, las dos ventanas de enfrente cuestan entre " + lf.low + " y " + lf.high + ". Sean confirma el precio exacto en una cotización gratis."
                             : "On exotic and luxury vehicles, the two front windows run " + lf.low + " to " + lf.high + ". Sean confirms the exact price on a free quote.";
      }
      if (B.luxury) { B.facts.auto = 1; B.facts.luxurySaid = 1; B.cerKey = "luxury"; return luxuryText(); }
      if (sc.indexOf("strip") >= 0 && sc.indexOf("full") < 0 && sc.indexOf("fronts") < 0 && sc.indexOf("ws") < 0) return S.fact.strip;
      if (sc.indexOf("removal") >= 0 || sc.indexOf("strip") >= 0) return null;
      if (sc.indexOf("fronts") >= 0 && sc.indexOf("full") < 0) { B.cerKey = "fronts"; return S.fact.priceClass.fronts; }
      if ((sc.indexOf("rear") >= 0 || sc.indexOf("sides") >= 0) && sc.indexOf("full") < 0) return null;
      var label = norm((B.model || "") + " " + (B.clsLabel || ""));
      var pb = premiumBody();
      if (pb) {
        if (pb !== "unknown") B.premAskModel = false; else B.premAskModel = true;
        B.cerKey = pb === "large" ? "large" : pb === "suv" ? "suv" : pb === "sedan" ? "premiumSedan" : "premiumUnknown";
        return pb === "large" ? S.fact.priceClass.large : pb === "suv" ? S.fact.priceClass.suv : pb === "sedan" ? premiumSedanText() : premiumUnknownText();
      }
      if (B.cls === "rv") return null;
      if (B.cls === "van" || LARGE_RE.test(label)) { B.cerKey = "large"; return S.fact.priceClass.large; }
      if (B.cls === "suv" || B.cls === "truck" || B.cls === "hd") { B.cerKey = "suv"; return S.fact.priceClass.suv; }
      if (B.cls === "car" && /\b(sedan|coupe|convertible|hatchback)\b/.test(label)) { B.cerKey = "sedan"; return S.fact.priceClass.sedan; }
      if (B.cls === "car" && B.model && !/\b(car|carro|coche)\b/.test(norm(B.model))) { B.cerKey = "sedan"; return S.fact.priceClass.sedan; }
      B.cerKey = "all";
      return S.fact.auto;
    }

    // Ceramic "starting at" prices (Sean approved 4:59 PM Dec 9). Table: chat-kb.js CERAMIC.
    var CER = K.CERAMIC || {};
    function ceramicPriceText(key) {
      var c = CER, es = lang === "es";
      function en(x) { return /^A/.test(x) ? "an " : "a "; }
      switch (key) {
        case "sedan": return es ? "La cerámica en un sedán o coupé empieza en " + c.sedan + "." : "Ceramic on a sedan or coupe starts at " + c.sedan + ".";
        case "premiumSedan": { var mk = premiumMake().replace(" and ", es ? " y " : " and ");
          return es ? "La cerámica en un sedán o coupé " + mk + " empieza en " + c.premiumSedan + "." : "Ceramic on " + en(mk) + mk + " sedan or coupe starts at " + c.premiumSedan + "."; }
        case "suv": return es ? "La cerámica en una SUV o pickup empieza en " + c.suv + "." : "Ceramic on an SUV or pickup starts at " + c.suv + ".";
        case "large": return es ? "La cerámica en una SUV grande o van empieza en " + c.large + "." : "Ceramic on a large SUV or van starts at " + c.large + ".";
        case "luxury": return es ? "La cerámica en vehículos exóticos y de lujo empieza en " + c.luxury + "." : "Ceramic on exotic and luxury vehicles starts at " + c.luxury + ".";
        case "fronts": return es ? "La cerámica en las dos ventanas de enfrente cuesta " + c.fronts + "." : "Ceramic on the two front windows is " + c.fronts + ".";
        case "luxuryFronts": return es ? "La cerámica en las dos ventanas de enfrente de vehículos exóticos y de lujo cuesta entre " + c.luxuryFrontsLow + " y " + c.luxuryFrontsHigh + "."
                                       : "Ceramic on the two front windows of exotic and luxury vehicles runs " + c.luxuryFrontsLow + " to " + c.luxuryFrontsHigh + ".";
        case "premiumUnknown": return es ? "La cerámica: sedanes " + premiumMake() + " desde " + c.premiumSedan + ", SUV desde " + c.suv + ", SUV grande o van desde " + c.large + "."
                                         : "Ceramic: " + premiumMake() + " sedans from " + c.premiumSedan + ", SUVs from " + c.suv + ", large SUVs or vans from " + c.large + ".";
        case "all": return es ? "La cerámica empieza en " + c.sedan + " para un sedán o coupé, " + c.suv + " para una SUV o pickup y " + c.large + " para una SUV grande o van. Las dos ventanas de enfrente en cerámica cuestan " + c.fronts + "."
                              : "Ceramic starts at " + c.sedan + " for a sedan or coupe, " + c.suv + " for an SUV or pickup, and " + c.large + " for a large SUV or van. Ceramic on the two front windows is " + c.fronts + ".";
        case "windshield": return es ? "El parabrisas completo en cerámica empieza en " + c.windshield + "." : "Ceramic on a full windshield starts at " + c.windshield + ".";
        case "windshieldTruck": return es ? "El parabrisas completo en cerámica de una camioneta de tamaño completo cuesta entre " + c.windshieldTruckLow + " y " + c.windshieldTruckHigh + "."
                                          : "Ceramic on a full-size truck windshield runs " + c.windshieldTruckLow + " to " + c.windshieldTruckHigh + ".";
        case "windshieldHeavy": return es ? "El parabrisas completo en cerámica de una camioneta de trabajo pesado cuesta " + (c.windshieldHeavy || c.windshieldTruckHigh) + "."
                                          : "Ceramic on a heavy-duty truck windshield is " + (c.windshieldHeavy || c.windshieldTruckHigh) + ".";
        case "windshieldAll": return es ? "El parabrisas completo en cerámica empieza en " + c.windshield + " en carros, SUV y camionetas pequeñas o medianas. En una camioneta de tamaño completo cuesta entre " + c.windshieldTruckLow + " y " + c.windshieldTruckHigh + ". En una de trabajo pesado cuesta " + (c.windshieldHeavy || c.windshieldTruckHigh) + "."
                                        : "Ceramic on a full windshield starts at " + c.windshield + " on cars, SUVs, and small or midsize trucks. Full-size trucks run " + c.windshieldTruckLow + " to " + c.windshieldTruckHigh + ". Heavy-duty trucks are " + (c.windshieldHeavy || c.windshieldTruckHigh) + ".";
      }
      return "";
    }
    function ceramicListText() {
      var c = CER;
      var tax = S.fact.tax ? " " + S.fact.tax : "";
      if (lang === "es") return "Precios de cerámica (desde): polarizado completo " + c.sedan + " sedán o coupé, " + c.premiumSedan + " sedán BMW, Mercedes, Audi o Lexus, " + c.suv + " SUV o pickup, " + c.large + " SUV grande o van, y desde " + c.luxury + " vehículos exóticos y de lujo. Las dos ventanas de enfrente en cerámica cuestan " + c.fronts + " (" + c.luxuryFrontsLow + " a " + c.luxuryFrontsHigh + " en exóticos y de lujo). Parabrisas completo en cerámica desde " + c.windshield + " (" + c.windshieldTruckLow + " a " + c.windshieldTruckHigh + " en camionetas de tamaño completo, " + (c.windshieldHeavy || c.windshieldTruckHigh) + " en trabajo pesado). Sean confirma el precio exacto en una cotización gratis." + tax;
      return "Ceramic prices (starting at): full tint " + c.sedan + " sedan or coupe, " + c.premiumSedan + " BMW, Mercedes, Audi or Lexus sedan, " + c.suv + " SUV or pickup, " + c.large + " large SUV or van, and from " + c.luxury + " exotic and luxury vehicles. Ceramic on the two front windows is " + c.fronts + " (" + c.luxuryFrontsLow + " to " + c.luxuryFrontsHigh + " on exotic and luxury). Ceramic on a full windshield starts at " + c.windshield + " (" + c.windshieldTruckLow + " to " + c.windshieldTruckHigh + " on a full-size truck, " + (c.windshieldHeavy || c.windshieldTruckHigh) + " on a heavy-duty truck). Sean confirms the exact price on a free quote." + tax;
    }
    function ceramicLine(key) {
      var cp = ceramicPriceText(key || B.cerKey || "all");
      return S.fact.ceramic + (cp ? " " + cp : "");
    }

    function addWindshieldCeramic(r) {
      // Ceramic windshield price after the standard windshield price (not for luxury, handled earlier).
      if (!r || B.facts.ceramicWs) return r;
      var msgs = (r.messages || [r.text]).slice();
      var all = msgs.join(" ");
      var truck = /\$185/.test(all), heavy = /\*\*\$210\*\*/.test(all), reg = /\*\*\$160\*\*/.test(all);
      var key = null;
      if (truck && heavy && reg) key = "windshieldAll";
      else if (heavy && !truck && !reg) key = "windshieldHeavy";
      else if (truck && !reg) key = "windshieldTruck";
      else if (reg && !truck && !heavy) key = "windshield";
      if (!key) return r;
      var cp = ceramicPriceText(key);
      if (!cp) return r;
      B.facts.ceramicWs = 1;
      // Standard price is already in the first line. Benefits first, then the ceramic price.
      msgs.splice(1, 0, S.fact.ceramic + " " + cp);
      return out(msgs, r.quick, { lead: r.lead, intake: r.intake });
    }

    function ceramicSoon(r) {
      // Follow a "starting at" car price with the ceramic upsell (once per chat), before the next question.
      if (B.div !== "auto" || B.facts.heatAuto || B.facts.ceramic || !B.facts.auto) return r;
      if (B.scope.indexOf("removal") >= 0 || B.scope.indexOf("strip") >= 0) return r;
      var msgs = (r.messages || [r.text]).slice();
      if (!B.facts.luxurySaid && !msgs.some(function (m) { return /\$\d/.test(m); })) return r;
      B.facts.ceramic = 1;
      msgs.splice(1, 0, ceramicLine());
      return out(msgs, r.quick, { lead: r.lead, intake: r.intake });
    }
    function routeAuto(p) {
      if (qEligible(p)) return qStart(p);
      var r = routeAutoCore(p);
      return ceramicSoon(r);
    }
    function routeAutoAfter(parts) {
      return ceramicSoon(routeAutoAfterCore(parts));
    }
    function routeAutoCore(p) {
      var parts = [ackAuto()];
      var f = null;
      if (p.scopes.indexOf("removal") >= 0) f = factOnce("removal");
      else if (p.scopes.indexOf("sunroof") >= 0) f = factOnce("sunroof");
      if (!f && /tesla|cybertruck/i.test(B.model || "")) f = factOnce("tesla");
      if (!f && p.priceQ) { f = autoPriceText(); if (f) B.facts.auto = 1; }
      if (!f && p.two) f = factOnce("two");
      if (!f && p.dark && !p.law) f = factOnce("dark");
      if (!f && p.goal === "heat") f = factOnce("heatAuto");
      if (!f && (p.priceQ || !B.facts.auto)) { f = autoPriceText(); if (f) B.facts.auto = 1; }
      if (!f && B.premAskModel && p.veh && !p.veh.makeOnly) { f = autoPriceText(); }
      if (f) parts[0] = parts[0] + " " + f;
      var specific = !!(B.model || ctx.ymm);
      if (B.two && !B.twoDone) { B.pend = "two"; parts.push(S.ask.two); return out(parts, []); }
      if ((B.scope.length && specific) || (B.answers >= 2 && (B.scope.length || specific))) return leadOffer(parts);
      if (!B.scope.length && !B.premAskModel) { B.pend = "scope"; parts.push(S.ask.scope); return out(parts, S.scopeChips); }
      B.pend = "vehicle"; parts.push(S.ask.ymm); return out(parts, []);
    }
    function routeHomeCom(p) {
      var isRes = B.div === "res";
      var ackMap = isRes ? S.homeAck : S.comAck;
      var parts = [];
      var head = B.answers <= 1 || p.div ? (ackMap[B.key || (isRes ? "home" : "business")] + ", " + S.got) : "";
      var f = null;
      if (p.goal) f = factOnce(p.goal === "heat" ? "heat" : p.goal);
      if (!f) f = factOnce(isRes ? "home" : "com");
      parts.push((head ? head + " " : "") + (f || ""));
      if (p.priceQ) parts[0] += " " + S.fact.quoteAfter;
      if (isRes) { var rf = factOnce("reflective"); if (rf) parts.push(rf); }
      if (p.town) parts.push(S.townIn(p.town.name, p.town.county));
      if (B.answers >= 2 || (B.goal && B.town)) return leadOffer(parts);
      if (!B.goal) { B.pend = isRes ? "goalHome" : "goalCom"; parts.push(isRes ? S.ask.goalHome : S.ask.goalCom); return out(parts, S.goalChips); }
      B.pend = "town"; parts.push(S.ask.town); return out(parts, []);
    }
    function routeMarine(p) {
      if (RX.boatInfo.test(p.t) && !B.boat) B.boat = p.raw.slice(0, 60);
      var parts = [S.marAck + " " + (factOnce("mar") || (p.priceQ ? S.fact.mar : ""))];
      if (RX.curtains.test(p.t)) parts.push(S.fact.curtains);
      if (B.boat || B.answers >= 2) return leadOffer(parts);
      B.pend = "boat"; parts.push(S.ask.boat); return out(parts, []);
    }
    function routeNoDiv(p) {
      var lead = p.unsure ? S.unsure : S.generic;
      var f = p.goal ? S.fact[p.goal === "heat" ? "general" : p.goal] || S.fact.general : (p.unsure || p.dark ? S.fact.general : "");
      B.pend = "div";
      return out([lead + (f ? " " + f : ""), S.ask.div], S.greetChips);
    }
    function route(p) {
      B.answers++;
      absorb(p);
      if (!B.div) return routeNoDiv(p);
      if (B.div === "auto") return routeAuto(p);
      if (B.div === "mar") return routeMarine(p);
      return routeHomeCom(p);
    }

    // A short free-text answer to the question we just asked.
    function takePending(p, raw) {
      var k = B.pend; if (!k) return null;
      var txt = String(raw || "").replace(/\s+/g, " ").trim().replace(/[.!]+$/, "").slice(0, 60);
      if (p.q || p.words > 8 || !txt) return null;
      if (/^ (no|nope|nah|no thanks|not now|skip|cancel|stop) $/.test(p.t) && k !== "div") return null;
      if (k === "div") return null;
      B.answers++;
      if (k === "vehicle") { B.model = txt; touch("vehicle: " + txt); }
      else if (k === "scope") { B.scope.push(p.unsure ? "not sure yet" : txt.toLowerCase()); }
      else if (k === "goalHome" || k === "goalCom") { B.goal = p.goal || (p.unsure ? "not sure" : txt.toLowerCase()); }
      else if (k === "town") { B.town = txt; }
      else if (k === "boat") { B.boat = txt; }
      else if (k === "two") { B.twoText = txt; B.twoDone = true; }
      B.pend = null;
      sync();
      var ack = lang === "es" ? "Perfecto." : "Got it.";
      if (k === "town") { var tw = p.town || findTown(" " + norm(txt) + " "); ack = tw ? S.townIn(tw.name, tw.county) : S.townIn(cap(txt), null); }
      if (B.div === "auto" && k !== "two") return routeAutoAfter([ack]);
      if (B.div === "res" || B.div === "com") {
        if (k !== "town" && !B.town && B.answers < 2) { B.pend = "town"; return out([ack + (p.goal ? " " + (factOnce(p.goal) || "") : ""), S.ask.town], []); }
        return leadOffer([ack]);
      }
      return leadOffer([ack]);
    }
    function routeAutoAfterCore(parts) {
      var specific = !!(B.model || ctx.ymm);
      if ((B.scope.length && specific) || B.answers >= 2) return leadOffer(parts);
      if (!B.scope.length) { B.pend = "scope"; parts.push(S.ask.scope); return out(parts, S.scopeChips); }
      B.pend = "vehicle"; parts.push(S.ask.ymm); return out(parts, []);
    }

    function topicReply(p) {
      var t = p.t, T = S.topic;
      var hasCar = RX.autoWord.test(t) || !!p.veh;
      var d = hasCar ? "auto" : (p.div || B.div || ctx.svc);
      if (RX.dealer.test(t)) { ctx.lead = { step: "name" }; B.pend = null; touch("shop account"); return out([T.dealer, S.ask.name], []); }
      var hits = [], quick = null;
      function hit(topic, parts) { touch(topic); hits.push(parts); }
      if (RX.other.test(t)) hit("other service question", [T.other]);
      if (RX.lifetime.test(t) && (RX.warranty.test(t) || /lifetime|de por vida|manufacturer|fabricante/.test(t))) hit("guarantee question", [S.guaranteeLead, S.guarantee[0].replace(/^(Yeah|Sí)\. /, ""), S.guarantee[1], S.filmWarranty]);
      else if (p.q && RX.defect.test(t) && !RX.oldTint.test(t)) hit("guarantee question", S.guarantee.slice());
      if (RX.cure.test(t)) hit("cure time question", [T.cure]);
      if (RX.duration.test(t)) hit("job length question", [T.duration]);
      if (RX.hours.test(t)) hit("hours question", [T.hours]);
      if (RX.payment.test(t) && (p.q || p.words <= 4 || /\b(deposit|deposito|anticipo|enganche)\b/.test(t))) {
        var pay = (d === "res" || d === "com" || d === "mar") ? T.paymentVisit : ((d === "auto" || hasCar) ? T.paymentAuto : T.payment);
        hit("payment question", [pay]);
      }
      if (p.q && RX.heatQ.test(t) && RX.heat.test(t)) hit("heat question", [d === "res" || d === "com" ? T.heatAmountHome : T.heatAmountAuto]);
      var heatHit = p.q && RX.heatQ.test(t) && RX.heat.test(t);
      if (RX.brandNames.test(t) || (p.q && RX.brands.test(t) && !heatHit)) hit("film brands question", [T.brands]);
      if (RX.insurance.test(t)) hit("insurance question", [T.insurance]);
      if (RX.location.test(t) && !p.town) hit("location question", [T.location]);
      if ((RX.mobile.test(t) || /\bvenir\b/.test(t)) && !p.town) hit("mobile question", [(d === "res" || d === "com") ? T.mobileHome : T.mobileAuto]);
      if (RX.sameDay.test(t) && (p.q || /\b(can you|could you|come|today|hoy)\b/.test(t))) { hit("same-day question", [T.sameDay]); ctx.offered = true; quick = [S.quoteChip]; }
      if (RX.discount.test(t) && (p.q || p.words <= 6) && !RX.compare.test(t.replace(/ cheaper /, " "))) hit("discount question", [T.discount]);
      if (RX.photos.test(t) && (p.q || p.words <= 5)) hit("photos question", [T.photos]);
      if (RX.why.test(t)) hit("why us", [T.why]);
      if (RX.reflective.test(t) && !hasCar && !RX.law.test(t) && (p.res || B.div === "res" || ctx.svc === "res" || /\b(home|house|window film|film|casa|ventanas)\b/.test(t))) { hit("reflective film", [T.reflective]); B.facts.reflective = 1; if (!B.div) { B.div = "res"; ctx.svc = "res"; } }
      if (RX.about.test(t)) hit("about question", [T.about]);
      if (p.q && p.classCount >= 2 && RX.compare.test(t)) {
        hit("pricing", [S.fact.size]);
        B.div = "auto"; ctx.svc = "auto"; if (!(B.model || ctx.ymm)) B.pend = "vehicle";
      }
      if (RX.ballpark.test(t)) {
        hit("pricing", [T.ballpark]);
        if (!B.div) { B.div = "auto"; ctx.svc = ctx.svc || "auto"; }
        if (!(B.model || ctx.ymm) && B.div === "auto") B.pend = B.pend || "vehicle";
      }
      if (!hits.length) return null;
      if (RX.warranty.test(t) && !(RX.lifetime.test(t))) hits.push(S.guarantee.slice());
      var parts = [];
      hits.slice(0, 3).forEach(function (h) { parts = parts.concat(h); });
      return withReask(parts, quick);
    }

    function fallback(raw) {
      touch("other question");
      logUnanswered(raw, lang);
      var parts = S.fallback.slice();
      var q = pendingQuestion();
      if (q) parts.push(S.ask.back + q.charAt(0).toLowerCase() + q.slice(1));
      ctx.offered = true;
      return out(parts, [S.quoteChip]);
    }
    var FALLBACK_RE = /won't guess|no voy a adivinar/;
    var OPENING_RE = /What are you looking to get tinted\?|¿Qué te gustaría polarizar\?/;

    function viaBase(text, raw) {
      var r = base.handle(text);
      if (!r) return r;
      if (FALLBACK_RE.test(r.text || "")) {
        var f = fallback(raw);
        f.intake = r.intake; return f;
      }
      if (ctx.awaiting === "svcpick" && !(r.quick && r.quick.length)) r.quick = S.greetChips.slice();
      if (ctx.svc === "res" && !B.facts.reflective && !ctx.lead && !OPENING_RE.test(r.text || "")) {
        B.facts.reflective = 1;
        var withRef = (r.messages || [r.text]).slice(); withRef.push(S.fact.reflective);
        r = out(withRef, r.quick, { lead: r.lead, intake: r.intake });
      }
      var lastMsg = (r.messages || [r.text]).slice(-1)[0] || "";
      if (OPENING_RE.test(lastMsg) && ctx.svc === "auto" && !/^(Hey|¡Hola)/.test(r.text || "")) {
        // never loop back to the opening question once we know it's a vehicle
        var p2 = parse(text, lang); p2.div = "auto"; return route(p2);
      }
      if (OPENING_RE.test(lastMsg) && !(r.quick && r.quick.length)) r.quick = S.greetChips.slice();
      return r;
    }
    // Ask the engine a side question without letting it swallow the answer to its intake.
    function sideQuestion(text, raw) {
      var savedAsk = ctx.ask, savedAwait = ctx.awaiting;
      if (savedAsk && savedAsk !== "done") ctx.ask = null;
      ctx.awaiting = null;
      var r = viaBase(text, raw);
      if (savedAsk && savedAsk !== "done" && !ctx.ask) ctx.ask = savedAsk;
      if (savedAwait && !ctx.awaiting && !ctx.lead) ctx.awaiting = savedAwait;
      var q = pendingQuestion();
      var msgs = (r.messages || [r.text]).slice();
      if (q && msgs.join(" ").indexOf(q) < 0 && !/\?\s*$/.test(msgs[msgs.length - 1] || "")) {
        msgs.push(S.ask.back + q.charAt(0).toLowerCase() + q.slice(1));
        r = out(msgs, r.quick && r.quick.length ? r.quick : (B.pend ? pendChips(B.pend) : []), { lead: r.lead, intake: r.intake });
      }
      return r;
    }

    function finish(r) {
      if (!r) return r;
      if (!r.intake && base.snapshot) r.intake = base.snapshot();
      // "How to measure your windows" video (Sean 5:32 PM Dec 9): offered once, on the first home or commercial reply.
      var mdiv = B.div || ctx.svc;
      if ((mdiv === "res" || mdiv === "com") && !B.measureOffered && !ctx.lead) {
        B.measureOffered = true;
        r.video = "measure";
        var msgs = (r.messages || [r.text]).slice();
        msgs.splice(Math.max(1, msgs.length - 1), 0, MV.line);
        r.messages = msgs; r.text = msgs.join("\n\n");
      }
      if (B.q && B.q.parts && B.q.parts.length && r.intake) {
        var qd = qDetails();
        if (qd && String(r.intake.details || "").indexOf("Coverage:") < 0) r.intake.details = (String(r.intake.details || "") + " " + qd).trim();
      }
      if (r.lead) {
        if (B.complaint) {
          r.lead.interest = "COMPLAINT, please call back. " + r.lead.interest;
          r.lead.topics = "complaint" + (r.lead.topics ? ", " + r.lead.topics : "");
          B.complaint = false;
        }
        B.offered = false; B.pend = null;
      }
      return r;
    }


    // =====================================================================================
    // Step-by-step qualify flow (Sean 5:09 PM Dec 9). One question per message:
    //   1 year/make/model  2 how dark  3 what + a shade for each part  4 standard or ceramic  5 the price.
    // No price appears before step 5 unless the visitor asks for one outright.
    // Prices come only from chat-kb.js: STANDARD, PREMIUM_SEDAN, LUXURY_FROM, LUXURY_FRONTS, CERAMIC.
    // =====================================================================================
    var QF = S.flow;
    var MV = S.measureVideo;
    var Q_PARTS = ["full", "fronts", "ws", "removal", "rear", "sides", "sunroof", "strip"];
    function qNum(x) { return parseInt(String(x || "").replace(/[^\d]/g, ""), 10); }
    function qMoney(n) { return "$" + n; }
    function qFill(str, map) { return String(str).replace(/\{(\w+)\}/g, function (_, k) { return map[k] != null ? map[k] : ""; }); }

    function qEligible(p) {
      if (B.q || ctx.lead || B.div !== "auto") return false;
      if (p.priceQ || p.two || p.mar || p.res || p.com) return false;
      if (p.q && !p.serviceQ) return false;
      if (B.cls === "rv" || /\b(rv|motorhome|motor home|bus)\b/.test(p.t)) return false;
      if (p.scopes.some(function (x) { return x !== "full" && x !== "fronts"; })) return false;
      if (B.scope.indexOf("removal") >= 0) return false;   // removal is quote-only: it never enters the price flow
      if (B.luxury && !p.veh) return false;          // "luxury car" keeps the direct "priced from" answer
      if (p.veh) return !!p.year;                     // a named vehicle starts the flow only with a year (year, make, model)
      return true;                                    // generic "my car", "Car, truck or SUV"
    }
    function qStart(p) {
      B.q = { on: true, step: null, defShade: null, parts: [], film: null, partsDone: false, pendPart: null, tries: {}, last: null };
      if (!p.veh && p.classCount > 1 && !B.model) { B.cls = null; B.clsLabel = null; ctx.vehicle = null; }
      p.scopes.forEach(function (k) { qAddPart(k, null); });
      var pv = qShadeVals(p.t);
      if (pv.length) qSetDefault(pv[0].v);
      B.answers++;
      var pre = [];
      if (B.model) pre.push(qFill(QF.ack, { v: vehicleLabel() }));
      else pre.push(QF.intro);
      return qNext(pre);
    }

    // ----- shades and parts
    function qShadeVals(t, markedOnly) {
      // Shades in a normalized text: "20%", "20 percent", or a bare 5 to 90 between spaces. Returns [{v, end}].
      var res = [], re = /(?:^|\s)(\d{1,2})(\s?%|\s?percent|\s?por ciento)?(?=\s|$)/g, m;
      var s = " " + t + " ";
      re = /(?:^|\s)(\d{1,2})(\s?%|\s?percent|\s?por ciento)?(?=\s|$)/g;
      while ((m = re.exec(s))) {
        var n = parseInt(m[1], 10), marked = !!m[2];
        var after = s.slice(m.index + m[0].length).trim().split(" ")[0] || "";
        if (!marked && (markedOnly || n < 5 || n > 90)) continue;
        if (marked && (n < 3 || n > 95)) continue;
        if (!marked && /^(doors?|windows?|puertas?|ventanas?|series|serie|cars?|carros?|trucks?|vehicles?|years?)$/.test(after)) continue;
        res.push({ v: n + "%", end: m.index + m[0].length });
        re.lastIndex = m.index + m[0].length - 1;
      }
      return res;
    }
    function qSetDefault(v) {
      if (!B.q.defShade) B.q.defShade = v;
      B.q.parts.forEach(function (x) { if (!x.shade && x.k !== "removal") x.shade = B.q.defShade; });
    }
    function qAddPart(k, shade) {
      var Q = B.q;
      if (Q_PARTS.indexOf(k) < 0) return null;
      var f = null;
      Q.parts.forEach(function (x) { if (x.k === k) f = x; });
      if (!f) { f = { k: k, shade: null }; Q.parts.push(f); }
      if (k !== "removal") { if (shade) f.shade = shade; else if (!f.shade && Q.defShade) f.shade = Q.defShade; }
      Q.last = f;
      return f;
    }
    function qScopesOf(seg) {
      var sc = parse(seg, lang).scopes;
      return sc.filter(function (k) { return Q_PARTS.indexOf(k) >= 0; }).filter(function (k, i, a) { return a.indexOf(k) === i; });
    }
    // Reads "full car 20%, windshield 35%" in either order. Returns {items:[{k, shade|null}], loose:"20%"|null}
    function qParseParts(raw, markedOnly) {
      var txt = String(raw || "").replace(/[,;&+]/g, " and ");
      var segs = norm(txt).trim().split(/ (?:and|then|plus|with|also|y|con|luego|ademas|e) /);
      var items = [], loose = null;
      function feed(seg) {
        var sh = qShadeVals(seg, markedOnly), sc = qScopesOf(" " + seg + " ");
        if (!sc.length) {
          if (sh.length) {
            var tgt = null; items.forEach(function (x) { if (!x.shade && x.k !== "removal") tgt = x; });
            if (tgt) tgt.shade = sh[0].v; else if (!loose) loose = sh[0].v;
          }
          return;
        }
        sc.forEach(function (k) { items.push({ k: k, shade: sh.length ? sh[0].v : null }); });
      }
      segs.forEach(function (seg) {
        var sh = qShadeVals(" " + seg + " ", markedOnly);
        if (sh.length > 1) {
          var prev = 0, sp = " " + seg + " ";
          sh.forEach(function (x) { feed(sp.slice(prev, x.end)); prev = x.end; });
          if (sp.slice(prev).trim()) feed(sp.slice(prev));
        } else feed(seg);
      });
      return { items: items, loose: loose };
    }
    function qShadeLabel(x) {
      if (x.k === "removal") return "";
      if (x.shade && x.shade !== "none") return qFill(QF.at, { shade: x.shade });
      return QF.shadeUnset;
    }
    function qSummary() {
      return B.q.parts.map(function (x) { return QF.parts[x.k] + qShadeLabel(x); }).join(lang === "es" ? "; " : "; ");
    }
    function qDetails() {
      var Q = B.q; if (!Q || !Q.parts.length) return "";
      var bits = Q.parts.map(function (x) { return QF.parts[x.k] + (x.k === "removal" ? "" : " " + (x.shade && x.shade !== "none" ? x.shade : "shade TBD")); });
      return "Coverage: " + bits.join(", ") + "." + (Q.film ? " Film: " + (Q.film === "both" ? "standard and ceramic (compare)" : Q.film) + "." : "");
    }
    function qSyncCtx() {
      var Q = B.q; if (!Q) return;
      if (Q.parts.length) {
        ctx.job = Q.parts.map(function (x) { return QF.parts[x.k] + (x.k === "removal" ? "" : " " + (x.shade && x.shade !== "none" ? x.shade : "shade TBD")); }).join(", ") + (Q.film ? " (" + (Q.film === "both" ? "standard or ceramic" : Q.film) + ")" : "");
        var shd = Q.parts.filter(function (x) { return x.k !== "removal" && x.shade && x.shade !== "none"; }).map(function (x) { return QF.parts[x.k] + " " + x.shade; }).join(", ");
        ctx.shade = shd || (Q.defShade && Q.defShade !== "none" ? Q.defShade : "Not sure, look at shades in person");
        if (Q.parts.some(function (x) { return x.k === "removal"; })) ctx.existingTint = "yes";
      }
    }

    // ----- vehicle class (reuses the same logic as the direct price answers)
    function qClassKey() {
      var sv = { sc: B.scope, fa: B.facts.auto, fl: B.facts.luxurySaid, pa: B.premAskModel, ck: B.cerKey };
      B.scope = ["full"]; B.cerKey = null;
      var t = autoPriceText();
      var key = t === null ? null : B.cerKey;
      B.scope = sv.sc; B.facts.auto = sv.fa; B.facts.luxurySaid = sv.fl; B.premAskModel = sv.pa; B.cerKey = sv.ck;
      return key;
    }
    function qNeedsClass() {
      var k = qClassKey();
      return k === "all" || k === "premiumUnknown" || k === null;
    }
    function qWsTier() {
      var t = norm((B.model || "") + " " + (B.vehHist || "") + " " + (B.clsLabel || ""));
      if (B.cls === "hd" || /\b(f ?(2[5-9]\d|[3-9]\d\d)|[2-9]500|super duty|heavy duty|dually)\b/.test(t)) return "heavy";
      if (/\b(f ?150|1500|tundra|titan|full size)\b/.test(t)) return "full";
      if (/\b(tacoma|colorado|canyon|ranger|frontier|ridgeline|gladiator|maverick|mid ?size|compact truck|small truck)\b/.test(t)) return "regular";
      if (B.cls === "truck" || /\b(silverado|sierra|ram|truck|pickup|troca|camion)\b/.test(t)) return "truck";
      return "regular";
    }

    // ----- price lines from the tables
    // line = { kind: "from"|"fixed"|"range"|"quote", lo, hi }
    function qLine(k, film, key) {
      var C = K.CERAMIC || {}, ST = K.STANDARD || {}, cer = film === "ceramic";
      var Q = { kind: "quote" };
      if (k === "full") {
        var tbl = { sedan: ST.sedan, premiumSedan: K.PREMIUM_SEDAN, suv: ST.suv, large: ST.large, luxury: K.LUXURY_FROM };
        var ctbl = { sedan: C.sedan, premiumSedan: C.premiumSedan, suv: C.suv, large: C.large, luxury: C.luxury };
        var v = (cer ? ctbl : tbl)[key];
        if (v) return { kind: "from", lo: qNum(v) };
        return Q;
      }
      if (k === "fronts") {
        if (key === "luxury") {
          var lf = K.LUXURY_FRONTS || {};
          if (cer) return C.luxuryFrontsLow ? { kind: "range", lo: qNum(C.luxuryFrontsLow), hi: qNum(C.luxuryFrontsHigh) } : Q;
          return lf.low && lf.high ? { kind: "range", lo: qNum(lf.low), hi: qNum(lf.high) } : Q;
        }
        var fv = cer ? C.fronts : ST.fronts;
        return fv ? { kind: "fixed", lo: qNum(fv) } : Q;
      }
      if (k === "ws") {
        if (key === "luxury") return Q;                                // exotic windshields stay quote-only, either film
        if (["sedan", "premiumSedan", "suv", "large"].indexOf(key) < 0) return Q;
        var tier = qWsTier();
        if (tier === "truck") return Q;
        if (tier === "regular") return cer ? { kind: "from", lo: qNum(C.windshield) } : { kind: "fixed", lo: qNum(ST.windshield) };
        if (tier === "heavy") return { kind: "fixed", lo: qNum(cer ? (C.windshieldHeavy || ST.windshieldHeavy) : ST.windshieldHeavy) };
        return { kind: "range", lo: qNum(cer ? C.windshieldTruckLow : ST.windshieldFullLow), hi: qNum(cer ? C.windshieldTruckHigh : ST.windshieldFullHigh) };
      }
      if (k === "strip") return ST.strip ? { kind: "fixed", lo: qNum(ST.strip) } : Q;
      if (k === "removal") return { kind: "note", text: QF.removalLine || QF.rmQuote };
      return Q;   // back window, sides, sunroof: exact price on a free quote
    }
    function qLineText(L) {
      if (L.kind === "note") return L.text;
      if (L.kind === "from") return qFill(QF.from, { x: qMoney(L.lo) });
      if (L.kind === "fixed") return qMoney(L.lo);
      if (L.kind === "range") return qFill(QF.range, { a: qMoney(L.lo), b: qMoney(L.hi) });
      return QF.quote;
    }
    function qBlock(film, key) {
      var lines = B.q.parts.map(function (x) { return { x: x, L: qLine(x.k, film, key) }; });
      var msg = [film === "ceramic" ? QF.priceCer : QF.priceStd].concat(lines.map(function (e) {
        return "\u2022 " + QF.parts[e.x.k] + qShadeLabel(e.x) + ": " + qLineText(e.L);
      })).join("\n");
      var priced = lines.filter(function (e) { return e.L.kind !== "note"; });
      var allNum = priced.length >= 2 && priced.every(function (e) { return e.L.kind !== "quote"; });
      if (allNum) {
        var lo = 0, hi = 0, anyFrom = false, anyRange = false;
        priced.forEach(function (e) { lo += e.L.lo; hi += (e.L.hi != null ? e.L.hi : e.L.lo); if (e.L.kind === "from") anyFrom = true; if (e.L.kind === "range") anyRange = true; });
        msg += "\n" + (anyFrom ? qFill(QF.total, { x: qMoney(lo) }) : anyRange ? qFill(QF.totalRange, { a: qMoney(lo), b: qMoney(hi) }) : qFill(QF.totalFixed, { x: qMoney(lo) }));
      }
      return { text: msg, anyNumber: lines.some(function (e) { return e.L.kind !== "quote"; }) };
    }
    function qFilmMatters(key) {
      // Ask standard vs ceramic only when a tinted part has a number. Removal hours and the visor strip are the same either film.
      return B.q.parts.some(function (x) {
        if (x.k === "removal" || x.k === "strip") return false;
        var a = qLine(x.k, "standard", key), b = qLine(x.k, "ceramic", key);
        return a.kind !== "quote" || b.kind !== "quote";
      });
    }

    // ----- what to ask next
    function qPrompt() {
      var Q = B.q, step = Q ? Q.step : null;
      if (step === "ymm") return { question: S.ask.ymm, quick: [] };
      if (step === "class") return { question: QF.classAsk, quick: QF.classChips.slice() };
      if (step === "shade") return { question: QF.shadeAsk, quick: K.SHADES.slice() };
      if (step === "parts") return { question: QF.partsAsk, quick: QF.partsChips.slice() };
      if (step === "partshade") return { question: QF.partAsk[Q.pendPart] || QF.shadeAsk, quick: K.SHADES.concat([QF.sameChip]) };
      if (step === "more") return { question: QF.moreAsk, quick: qMoreChips() };
      if (step === "film") return { question: QF.filmAsk, quick: QF.filmChips.slice() };
      return { question: S.ask.name, quick: [] };
    }
    function qMoreChips() {
      var have = B.q.parts.map(function (x) { return x.k; });
      var order = ["full", "fronts", "ws", "removal"];
      var chips = order.filter(function (k) { return have.indexOf(k) < 0; }).map(function (k) { return QF.partsChips[order.indexOf(k)]; });
      return chips.concat([QF.doneChip]);
    }
    function qNext(pre) {
      var Q = B.q, msgs = (pre || []).slice();
      qSyncCtx();
      function ask(step) { Q.step = step; B.pend = "qflow"; var pr = qPrompt(); msgs.push(pr.question); return out(msgs, pr.quick); }
      if (!B.model && !(Q.tries.ymm >= 2)) return ask("ymm");
      if (qNeedsClass() && !(Q.tries.cls >= 2)) return ask("class");
      if (!Q.defShade && !Q.parts.some(function (x) { return x.shade; }) && !Q.shadeAsked) { Q.shadeAsked = true; return ask("shade"); }
      if (!Q.parts.length && !Q.partsDone) return ask("parts");
      var open = Q.parts.filter(function (x) { return x.k !== "removal" && !x.shade && Q.defShade !== "none"; })[0];
      if (open && Q.parts.length > 1 && Q.defShade) { Q.pendPart = open.k; return ask("partshade"); }
      if (!Q.partsDone) {
        msgs.push(qFill(QF.soFar, { list: qSummary() }));
        return ask("more");
      }
      var key = qClassKey();
      if (!Q.film && qFilmMatters(key)) {
        B.facts.ceramic = 1;
        msgs.push(S.fact.ceramic);
        return ask("film");
      }
      return qPrice(msgs);
    }
    function qPrice(pre) {
      var Q = B.q, key = qClassKey(), msgs = (pre || []).slice();
      var film = Q.film || "standard";
      if (!qFilmMatters(key)) film = "none";
      if (film === "both") { msgs.push(qBlock("standard", key).text); msgs.push(qBlock("ceramic", key).text); }
      else if (film === "none") {
        var qb = Q.parts.map(function (x) { return "\u2022 " + QF.parts[x.k] + qShadeLabel(x) + ": " + QF.quote; });
        msgs.push([QF.priceQuoteOnly].concat(qb).join("\n"));
      } else msgs.push(qBlock(film, key).text);
      var close = [];
      if (key === "luxury") close.push(S.fact.luxury);   // already says Sean gives the exact price on a free quote
      else close.push(QF.closing);
      msgs.push(close.join(" "));
      Q.on = false; Q.step = "done"; B.qDone = true;
      B.facts.auto = 1; B.facts.ceramic = 1;
      touch("qualified: " + qSummary());
      qSyncCtx();
      return leadOffer(msgs);
    }

    // ----- handling an answer
    var Q_DONE_RE = /^ (thats (all|everything)|that is (all|everything)|nothing else|no more|done|nope|no|nah|no thanks|all set|im good|eso es todo|es todo|todo listo|nada mas|ya esta|listo|no gracias) $/;
    var Q_SAME_RE = /\b(same|mismo|igual|iguales)\b/;
    var Q_SKIP_RE = /\b(skip|never ?mind|cancel|just the price|price now|saltar|omitir|solo el precio|dame el precio)\b/;
    function qPriceAside(p) {
      // A visitor who asks for a price in the middle gets the existing answer, then we go back to the question.
      var parts = [];
      var wantFronts = p.scopes.indexOf("fronts") >= 0 && p.scopes.indexOf("full") < 0;
      var wantWs = p.scopes.indexOf("ws") >= 0;
      var key = qClassKey();
      if (wantWs || wantFronts) {
        var items = [];
        if (wantFronts) items.push("fronts");
        if (wantWs) items.push("ws");
        items.forEach(function (k) {
          var a = qLine(k, "standard", key), b = qLine(k, "ceramic", key);
          parts.push(QF.parts[k] + ": " + qLineText(a));
          if (b.kind !== "quote" && b.kind !== "note") parts.push(S.fact.ceramic + " " + (lang === "es" ? "Cerámica: " : "Ceramic: ") + qLineText(b));
        });
        return parts;
      }
      var save = B.scope; B.scope = ["full"];
      var t = autoPriceText();
      B.scope = save;
      if (t) { parts.push(t); var cp = ceramicPriceText(B.cerKey || "all"); if (cp) parts.push(S.fact.ceramic + " " + cp); }
      return parts;
    }
    function qSeed(raw) {
      // Anything about shades and parts that came along with the vehicle answer is kept (only "%"-marked shades, so
      // model names like "CX-5" are never read as a shade).
      var pr = qParseParts(raw, true);
      pr.items.forEach(function (x) { if (x.shade && !B.q.defShade) B.q.defShade = x.shade; });
      if (!B.q.defShade && pr.loose) B.q.defShade = pr.loose;
      pr.items.forEach(function (x) { qAddPart(x.k, x.shade); });
      if (B.q.defShade) qSetDefault(B.q.defShade);
    }
    function qAbsorbVehicle(p) {
      var save = { sc: p.scopes, pc: p.pct };
      p.scopes = []; p.pct = null;
      absorb(p);
      p.scopes = save.sc; p.pct = save.pc;
    }
    function qAside(raw, text, p, pre) {
      // Questions in the middle: answer them (existing answers), then the current question comes back with its buttons.
      var tr = topicReply(p);
      if (tr) return tr;
      if (p.q || p.law) return sideQuestion(text, raw);
      return null;
    }
    function qRetry(msgs) {
      var pr = qPrompt(); B.pend = "qflow";
      var again = msgs.length && B.q.step === "ymm" && msgs[msgs.length - 1] === QF.ymmAgain;   // that sentence already asks it
      return out(again ? msgs : msgs.concat([pr.question]), pr.quick);
    }

    function qHandle(raw) {
      var Q = B.q, original = String(raw || "");
      var text = fixTypos(original);
      var p = parse(text, lang);
      var t = p.t;
      // The visitor changed topic (home, business, boat): leave the flow and let the normal router take it.
      if ((p.res || p.com || p.mar) && !p.veh) { Q.on = false; Q.step = "abandoned"; B.pend = null; if (!B.model) { ctx.vehicle = null; ctx.ymm = null; } return null; }
      // Complaints and "call me" keep their own handling.
      if (RX.complaint.test(t) || RX.callMe.test(t)) { Q.on = false; B.pend = null; return null; }
      B.turns++;
      B.answers++;
      var step = Q.step;
      // Ceramic price list, wherever we are.
      if (/\b(ceramic|ceramica|ceramico)\b/.test(t) && (p.priceQ || /\b(cuanto|precio|precios|costo|cuesta)\b/.test(t)) && !/\bcoating|recubrimiento/.test(t)) {
        return qRetry([ceramicListText()]);
      }
      if (Q_SKIP_RE.test(t) && step !== "ymm") {
        if (!Q.parts.length) qAddPart("full", null);
        Q.partsDone = true; if (!Q.film) Q.film = "standard";
        return qNext([]);
      }
      if (step === "ymm") {
        qAbsorbVehicle(p);
        var got = !!(p.veh || p.cls) || /\b(19|20)\d{2}\b/.test(t);
        if (p.priceQ) {
          if (got) { var pa = qPriceAside(p); if (B.model) return qNext(pa.concat([qFill(QF.ack, { v: vehicleLabel() })])); }
          return qRetry(qPriceAside(p));
        }
        if (p.veh) { qSeed(original); return qNext([qFill(QF.ack, { v: vehicleLabel() })]); }
        if (p.cls && !/^ ?(car|carro) ?$/.test(norm(p.cls.label || ""))) {
          // No model, but a vehicle size ("large SUV", "van", "sedan"): that is enough to price by size.
          Q.tries.ymm = 2; qSeed(original);
          return qNext([qFill(QF.ack, { v: vehicleLabel() })]);
        }
        var as = qAside(original, text, p); if (as) return as;
        Q.tries.ymm = (Q.tries.ymm || 0) + 1;
        if (Q.tries.ymm >= 2 || /^ (idk|dont know|not sure|no se|no estoy seguro) $/.test(t)) { Q.tries.ymm = 2; return qNext([]); }
        return qRetry([QF.ymmAgain]);
      }
      if (step === "class") {
        var cl = null;
        if (/\b(large|big|grande|van|minivan|suburban|tahoe|expedition|escalade|yukon)\b/.test(t)) cl = "van";
        else if (/\b(suv|crossover|pickup|pick up|truck|camioneta|troca|suvs)\b/.test(t)) cl = "suv";
        else if (/\b(sedan|coupe|car|carro|coche|compact|hatchback|convertible)\b/.test(t)) cl = "car";
        if (p.priceQ) return qRetry(qPriceAside(p));
        if (cl) {
          qSeed(original);
          B.cls = cl; B.clsLabel = cl === "van" ? (lang === "es" ? "van" : "van") : cl === "suv" ? "SUV" : (lang === "es" ? "sedán" : "sedan"); B.makeOnlyModel = false;
          return qNext([]);
        }
        var as2 = qAside(original, text, p); if (as2) return as2;
        Q.tries.cls = (Q.tries.cls || 0) + 1;
        if (Q.tries.cls >= 2) return qNext([]);
        return qRetry([]);
      }
      if (step === "shade") {
        var pp = qParseParts(original), sv = qShadeVals(t);
        if (pp.items.length) {
          // They gave the shade together with what they want done.
          pp.items.forEach(function (x) { if (x.shade && !Q.defShade) Q.defShade = x.shade; });
          if (!Q.defShade) Q.defShade = pp.loose || "none";
          pp.items.forEach(function (x) { qAddPart(x.k, x.shade); });
          qSetDefault(Q.defShade);
          return qNext([qFill(QF.shadeSet, { shade: Q.defShade })].filter(function () { return Q.defShade !== "none"; }));
        }
        if (sv.length) { Q.defShade = sv[0].v; qSetDefault(Q.defShade); return qNext([qFill(QF.shadeSet, { shade: Q.defShade })]); }
        if (p.unsure || /\b(not sure|dont know|idk|no se|no estoy segur[oa]|you tell me|recommend|recomienda)\b/.test(t)) { Q.defShade = "none"; qSetDefault("none"); return qNext([QF.shadeNone]); }
        if (p.priceQ) return qRetry(qPriceAside(p));
        var as3 = qAside(original, text, p); if (as3) return as3;
        Q.tries.shade = (Q.tries.shade || 0) + 1;
        if (Q.tries.shade >= 2) { Q.defShade = "none"; qSetDefault("none"); return qNext([QF.shadeNone]); }
        return qRetry([QF.shadeAgain]);
      }
      if (step === "partshade") {
        var psv = qShadeVals(t), part = null;
        Q.parts.forEach(function (x) { if (x.k === Q.pendPart) part = x; });
        if (Q_SAME_RE.test(t) && !psv.length) { if (part) part.shade = Q.defShade || "none"; Q.pendPart = null; return qNext([]); }
        if (psv.length && part) { part.shade = psv[0].v; Q.pendPart = null; return qNext([]); }
        if (p.unsure) { if (part) part.shade = "none"; Q.pendPart = null; return qNext([]); }
        if (p.priceQ) return qRetry(qPriceAside(p));
        var as4 = qAside(original, text, p); if (as4) return as4;
        return qRetry([QF.shadeAgain]);
      }
      if ((step === "parts" || step === "more") && Q.parts.length && !qParseParts(original).items.length &&
          /\b(ceramic|ceramica|ceramico|standard|estandar|both|ambos|ambas)\b/.test(t) && !p.q) {
        // They jumped ahead and named the film: that means they're done choosing parts.
        Q.partsDone = true;
        Q.film = /\b(both|ambos|ambas)\b/.test(t) ? "both" : /\b(ceramic|ceramica|ceramico)\b/.test(t) ? "ceramic" : "standard";
        return qNext([]);
      }
      if (step === "parts" || step === "more") {
        if (Q_DONE_RE.test(t)) {
          if (!Q.parts.length) return qRetry([]);
          Q.partsDone = true; return qNext([]);
        }
        var pr = qParseParts(original);
        if (pr.items.length || pr.loose) {
          var added = [];
          pr.items.forEach(function (x) {
            var had = Q.parts.some(function (y) { return y.k === x.k; });
            var f = qAddPart(x.k, x.shade);
            added.push({ f: f, had: had, explicit: !!x.shade });
          });
          if (pr.loose && !pr.items.length && Q.last && Q.last.k !== "removal") Q.last.shade = pr.loose;
          qSyncCtx();
          // A newly added part with no shade of its own, when other parts exist: ask which shade (one question per message).
          var needShade = added.filter(function (a) { return a.f && !a.had && !a.explicit && a.f.k !== "removal" && Q.parts.length > 1; })[0];
          if (needShade && Q.defShade && Q.defShade !== "none") { needShade.f.shade = null; Q.pendPart = needShade.f.k; Q.step = "partshade"; B.pend = "qflow"; var pq = qPrompt(); return out([QF.parts[needShade.f.k] + ", " + S.got, pq.question], pq.quick); }
          if (!needShade) added.forEach(function (a) { if (a.f && a.f.k !== "removal" && !a.f.shade) a.f.shade = Q.defShade || "none"; });
          return qNext([]);
        }
        if (p.priceQ) return qRetry(qPriceAside(p));
        if (/^ (yes|yeah|yep|sure|si|claro|ok|okay) $/.test(t)) return qRetry([]);
        var as5 = qAside(original, text, p); if (as5) return as5;
        return qRetry([]);
      }
      if (step === "film") {
        var film = null;
        if (/\b(both|ambos|ambas|las dos|los dos|compare|comparar)\b/.test(t)) film = "both";
        else if (/\b(ceramic|ceramica|ceramico|upgrade|cooler|mas fresco)\b/.test(t)) film = "ceramic";
        else if (/\b(standard|estandar|regular|basic|basica|normal|cheaper|cheapest|barata|economica|economico)\b/.test(t)) film = "standard";
        if (film) { Q.film = film; return qNext([]); }
        if (/\b(difference|diferencia|benefit|beneficio|worth|vale la pena|why|por que)\b/.test(t)) return qRetry([S.fact.heatAuto]);
        if (p.unsure) { Q.film = "both"; return qNext([]); }
        if (p.priceQ) { Q.film = "both"; return qNext([]); }
        var as6 = qAside(original, text, p); if (as6) return as6;
        return qRetry([QF.filmAgain]);
      }
      return null;
    }

    function handleCore(raw) {
      var original = String(raw || "");
      B.turns++;
      if (!original.trim()) return base.handle(original);
      var inLead = !!ctx.lead;
      var text = inLead ? original : fixTypos(original);
      var p = parse(text, lang);

      // 1. Complaints: say sorry, give the number, offer to have Sean call. No arguing, no promises.
      var defectFromUs = RX.defect.test(p.t) && RX.yourWork.test(p.t) && !RX.oldTint.test(p.t);
      if (RX.complaint.test(p.t) || defectFromUs || (RX.complaintWeak.test(p.t) && RX.yourWork.test(p.t))) {
        B.complaint = true; B.pend = null;
        ctx.lead = { step: "name" }; ctx.offered = false; ctx.ask = null; ctx.awaiting = null;
        touch("complaint");
        return out(S.topic.complaint.slice(), []);
      }

      // 2. Lead flow in progress (name, then phone)
      if (inLead) {
        var nameLike = /^(i'?m|im|my name|name'?s|it'?s|this is|soy|me llamo|mi nombre)\b/i.test(original.trim());
        if (ctx.lead.step === "name" && !nameLike && !p.q && (p.slots || p.year) && !/\d{7,}/.test(original.replace(/\D/g, ""))) {
          absorb(p);
          return out([(lang === "es" ? "Perfecto, " : "Got it, ") + (vehicleLabel() || jobLabel() || (lang === "es" ? "anotado" : "noted")) + ".", S.ask.name], []);
        }
        if (p.q) {
          var tr = topicReply(p);
          if (tr) return tr;
          return sideQuestion(original, original);
        }
        return viaBase(original, original);
      }

      var CER_Q = /\b(ceramic|ceramica|ceramico|ceramicas)\b/.test(p.t) && !/\bcoating|recubrimiento/.test(p.t) &&
        (p.priceQ || /\b(cuanto|precio|precios|costo|cuesta)\b/.test(p.t)) && !p.mar && !p.res && !p.com;
      if (CER_Q) {
        absorb(p);
        var cq = ceramicListText();
        var nxt = pendingQuestion();
        B.answers++;
        touch("ceramic price question");
        return out(nxt && nxt !== S.ask.div ? [cq, nxt] : [cq], []);
      }
      function luxuryWindshieldFollow(p) {
        if (!B.wsAsked || B.luxuryWsDone || !LUX_RE.test(p.t) || p.mar) return null;
        if (ctx.job && ctx.job !== "full windshield") return null;
        absorb(p); B.luxury = true; B.div = "auto"; ctx.ask = null; B.luxuryWsDone = true; B.luxuryWs = true;
        var lwv = vehicleLabel();
        var lws = (lwv ? S.your + lwv + ", " + S.got + " " : "") + (lang === "es" ? "En vehículos exóticos y de lujo, el parabrisas tiene un precio más alto; Sean te da el precio exacto en una cotización gratis."
                                                                                : "On exotic and luxury vehicles, the windshield is priced higher; Sean gives you the exact price on a free quote.");
        B.answers++;
        return leadOffer([lws]);
      }
      var lwf = luxuryWindshieldFollow(p);
      if (lwf) return lwf;

      // 3. The engine's vehicle intake (year/make/model, old tint, shade) keeps its answers.
      if (ctx.ask && ctx.ask !== "done" && !p.q) {
        var tri = topicReply(p);
        if (tri) return tri;
        return viaBase(text, original);
      }

      // 3b. Windshield questions keep the approved price table, except boats and RVs.
      if (p.ws && !p.mar && !(B.div === "mar") && !/\b(rv|motorhome|motor home|bus)\b/.test(p.t) && !p.law) {
        absorb(p);
        B.wsAsked = true;
        if (B.luxury) {
          // Exotic windshield: exact price on a written quote. No dollar amount.
          B.div = "auto";
          var lw = (ackAuto() + " " + (lang === "es" ? "En vehículos exóticos y de lujo, el parabrisas tiene un precio más alto; Sean te da el precio exacto en una cotización gratis."
                                                   : "On exotic and luxury vehicles, the windshield is priced higher; Sean gives you the exact price on a free quote.")).replace(/\s+/g, " ").trim();
          B.luxuryWs = true;
          B.answers++;
          return leadOffer([lw]);
        }
        var v = vehicleLabel();
        var r0 = base.handle(text + (v && norm(text).indexOf(norm(v).trim()) < 0 ? " " + v : ""));
        var others = B.scope.filter(function (s) { return s === "full" || s === "fronts" || s === "rear"; });
        if (others.length && r0 && r0.messages) {
          var extra = (lang === "es" ? (others[0] === "fronts" ? "Las ventanas de enfrente" : others[0] === "rear" ? "El vidrio de atrás" : "El resto del carro") + " va en tu cotización gratis." : (others[0] === "fronts" ? "The front windows go" : others[0] === "rear" ? "The back glass goes" : "The rest of the car goes") + " on your free quote too.");
          var m = r0.messages.slice(); m.splice(m.length - 1, 0, extra);
          r0 = out(m, r0.quick, { intake: r0.intake });
        }
        r0 = addWindshieldCeramic(r0);
        B.answers++;
        return r0;
      }
      if (p.ws && (p.mar || B.div === "mar")) { p.div = "mar"; return route(p); }
      if (p.ws && /\b(rv|motorhome|motor home|bus)\b/.test(p.t)) { p.div = "auto"; return route(p); }

      // 4. Questions about things only Sean can answer, and other side topics.
      var tr2 = topicReply(p);
      if (tr2) { if (p.slots && !p.q) absorb(p); return tr2; }

      // 5. Shade and rule questions get a shade answer. Price questions keep the retail card. No tint rules are stated.
      if (p.law && !p.priceQ && (p.q || RX.law.test(p.t))) return sideQuestion(text, original);

      // 5b. "How much for it?" after we know the job: answer in context instead of starting over.
      if (p.priceQ && !p.slots && (B.div === "auto" || B.div === "mar") && !ctx.lead) { B.answers++; return B.div === "auto" ? routeAuto(p) : routeMarine(p); }

      // 6. The first-answer router and follow-ups.
      var routerTurn = B.turns === 1 || B.pend || B.div;
      var statement = !p.q;
      if (p.slots && (statement || p.serviceQ || (p.div === "auto" && (p.scopes.length || p.veh || p.two)) || (p.priceQ && (p.scopes.length || p.veh || p.cls || p.auto)))) {
        // Car price questions go through the router so they get the retail "starting at" prices.
        return route(p);
      }
      if ((p.unsure || p.generic) && (!p.q || p.unsure) && !p.law && (routerTurn || !ctx.svc)) {
        if (B.div === "auto" && B.pend === "scope" && p.unsure) { B.answers++; B.scope.push("not sure yet"); sync(); B.pend = null; return routeAutoAfter([S.unsure]); }
        if (B.div && B.pend && p.unsure) { var tp = takePending(p, original); if (tp) return tp; }
        return route(p);
      }
      if (!p.q && (p.goal || p.dark) && !B.div && B.turns <= 2 && !p.priceQ && !p.law) return route(p);
      if (!p.q && (p.goal || p.dark) && B.div) { B.answers++; absorb(p); return B.div === "auto" ? routeAuto(p) : B.div === "mar" ? routeMarine(p) : routeHomeCom(p); }
      if (B.pend) {
        var taken = takePending(p, original);
        if (taken) return taken;
        if (p.q) return sideQuestion(text, original);
      }

      // 7. Everything else: the engine, with intake questions protected.
      if (p.q && ctx.ask && ctx.ask !== "done") return sideQuestion(text, original);
      return viaBase(text, original);
    }

    // "Remove tint" (Sean 5:26 PM Dec 9): ask whether it is a vehicle or a home/business.
    // Vehicle: year, make and model, then the quote and lead capture (no price). Home/business: lead capture.
    var RM_VEH_RE = /\b(vehicle|car|cars|truck|suv|auto|automovil|vehiculo|carro|camioneta|troca|pickup)\b/;
    var RM_HOME_RE = /\b(home|house|business|office|store|storefront|commercial|residential|building|casa|negocio|oficina|local|hogar|comercial|residencial|edificio)\b/;
    function rmMenu() { return out([QF.rmWhere], QF.rmWhereChips.slice()); }
    function rmVehicleYmm(pre) { B.rm = "veh"; B.div = "auto"; ctx.svc = "auto"; B.pend = "vehicle"; return out((pre || []).concat([S.ask.ymm]), []); }
    function rmHome(pre) { B.rm = null; B.div = B.div === "com" ? "com" : "res"; return leadOffer((pre || []).concat([QF.rmHomeQuote || QF.rmQuote])); }
    function rmStart() {
      B.rm = "where"; B.pend = null;
      if (B.scope.indexOf("removal") < 0) B.scope.push("removal");
      ctx.existingTint = "yes";
      B.answers++;
      return rmMenu();
    }
    function rmHandle(raw) {
      var original = String(raw || ""), text = fixTypos(original), p = parse(text, lang), t = p.t;
      if (RX.complaint.test(t) || RX.callMe.test(t)) { B.rm = null; return null; }
      if (B.rm === "where") {
        if (p.res || p.com) return rmHome([QF.rmHomeAck]);
        if (p.veh || RM_VEH_RE.test(t)) { B.rm = "veh"; return rmVehicleYmm([QF.rmVehAck]); }
        if (RM_HOME_RE.test(t)) return rmHome([QF.rmHomeAck]);
        if (p.mar) { B.rm = null; return null; }
        return out([QF.rmAgain], QF.rmWhereChips.slice());
      }
      // B.rm === "veh": waiting for the year, make and model, then the lead capture.
      if (p.res || p.com) return rmHome([]);
      if (p.priceQ && !p.veh && !/\b(19|20)\d{2}\b/.test(t)) return out([QF.rmQuote, S.ask.ymm], []);
      absorb(p);
      B.rm = null;
      return leadOffer([QF.rmQuote]);
    }
    // A bare removal request ("Remove tint", "tint removal", "old tint removal", "quitar polarizado"): only removal words, nothing else.
    var RM_WORDS = { remove: 1, removal: 1, removing: 1, take: 1, off: 1, quitar: 1, remover: 1, retirar: 1, quitando: 1, old: 1, viejo: 1, vieja: 1,
                     el: 1, la: 1, the: 1, tint: 1, polarizado: 1, film: 1, pelicula: 1, mi: 1, my: 1 };
    var RM_VERB = /\b(remove|removal|removing|take|quitar|remover|retirar|quitando)\b/;
    function rmBare(t) {
      var w = t.trim().split(/\s+/).filter(Boolean);
      return w.length > 0 && RM_VERB.test(t) && w.every(function (x) { return RM_WORDS[x]; });
    }
    function rmIsStart(p) {
      if (B.turns > 1 && B.div && B.div !== "auto") return false;
      if (p.scopes.indexOf("removal") < 0) return false;
      if (p.veh || p.year || p.res || p.com || p.mar || p.priceQ || p.q) return false;
      return rmBare(p.t);
    }
    // Learned paraphrases (chat-learned.js): a phrasing the chat used to dodge is answered as the existing question it means.
    // Only at the start of a topic, never in the middle of the lead or step-by-step questions.
    function learnedRewrite(raw) {
      var rws = K.REWRITES;
      if (!rws || !rws.length || ctx.lead || ctx.awaiting || B.rm || (B.q && B.q.on)) return raw;
      var n = norm(raw);
      for (var i = 0; i < rws.length; i++) if (rws[i].lang === lang && rws[i].re.test(n)) return rws[i].to;
      return raw;
    }
    function handle(raw) {
      raw = learnedRewrite(raw);
      if (B.rm && !ctx.lead) {
        var rr = rmHandle(raw);
        if (rr) return rr;
      }
      if (!B.q && !B.rm && !ctx.lead) {
        var pr = parse(fixTypos(String(raw || "")), lang);
        if (rmIsStart(pr)) { B.turns++; return rmStart(); }
      }
      if (B.q && B.q.on && !ctx.lead) {
        var fr = qHandle(raw);
        if (fr) return fr;
      }
      return handleCore(raw);
    }

    return {
      handle: function (x) { return finish(handle(x)); },
      greeting: function () { var g = base.greeting(); g.quick = S.greetChips.slice(); return g; },
      state: ctx,
      brain: B
    };
  }

  return { wrap: wrap, parse: parse, fixTypos: fixTypos, norm: norm, unanswered: readLog, clearUnanswered: clearLog, LOG_KEY: LOG_KEY };
});

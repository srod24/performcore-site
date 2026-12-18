/* PerformCore chat: ONE shared knowledge file for the English and Spanish chat.
   Auto tint prices are Sean's approved Option 1 retail card (Dec 17, 2026), matching the
   live Stripe catalog. Prices are plus Florida sales tax at checkout (6% Collier, 6.5% Lee).
   The $50 booking deposit is auto tint only. It comes off the final tint price, and the
   deposit itself is not taxed. Home, business, and boat visits do not use that deposit.
   Film brand names and tint rules are not stated. Sean confirms the exact price on a
   written quote after seeing the vehicle.
   Loaded before chat-brain.js, bot.js and bot-es.js. No network calls. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.PCChatKB = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  // ---------- Shared contact facts ----------
  var PHONE = "(239) 296-9853";
  var EMAIL = "hello@performcoregroup.com";

  // ---------- Vehicle lexicon (normalized: lowercase, no accents, hyphens dropped) ----------
  // [pattern, display label, class]  class: car | suv | truck | hd | van | rv
  var VEHICLES = [
    ["cybertruck", "Tesla Cybertruck", "truck"], ["model ?3", "Tesla Model 3", "car"], ["model ?y", "Tesla Model Y", "suv"],
    ["model ?s", "Tesla Model S", "car"], ["model ?x", "Tesla Model X", "suv"],
    ["f ?(250|350|450|550)", "Ford F-$1", "hd"], ["f ?150", "Ford F-150", "truck"], ["super ?duty", "Super Duty", "hd"],
    ["(silverado|sierra|ram) ?(2500|3500)(hd)?", "$1 $2", "hd"], ["(silverado|sierra|ram) ?1500", "$1 1500", "truck"],
    ["2500 ?hd|3500 ?hd", "HD truck", "hd"],
    ["camry", "Toyota Camry", "car"], ["corolla", "Toyota Corolla", "car"], ["prius", "Toyota Prius", "car"], ["rav ?4", "Toyota RAV4", "suv"],
    ["highlander", "Toyota Highlander", "suv"], ["4 ?runner", "Toyota 4Runner", "suv"], ["sequoia", "Toyota Sequoia", "suv"], ["land ?cruiser", "Land Cruiser", "suv"],
    ["tacoma", "Toyota Tacoma", "truck"], ["tundra", "Toyota Tundra", "truck"], ["sienna", "Toyota Sienna", "van"],
    ["accord", "Honda Accord", "car"], ["civic", "Honda Civic", "car"], ["cr ?v", "Honda CR-V", "suv"], ["hr ?v", "Honda HR-V", "suv"],
    ["pilot", "Honda Pilot", "suv"], ["passport", "Honda Passport", "suv"], ["odyssey", "Honda Odyssey", "van"], ["ridgeline", "Honda Ridgeline", "truck"],
    ["ranger", "Ford Ranger", "truck"], ["maverick", "Ford Maverick", "truck"], ["explorer", "Ford Explorer", "suv"], ["expedition", "Ford Expedition", "suv"],
    ["escape", "Ford Escape", "suv"], ["bronco", "Ford Bronco", "suv"], ["mustang", "Ford Mustang", "car"], ["transit", "Ford Transit", "van"],
    ["silverado", "Chevy Silverado", "truck"], ["tahoe", "Chevy Tahoe", "suv"], ["suburban", "Chevy Suburban", "suv"], ["equinox", "Chevy Equinox", "suv"],
    ["traverse", "Chevy Traverse", "suv"], ["trailblazer", "Chevy Trailblazer", "suv"], ["blazer", "Chevy Blazer", "suv"], ["malibu", "Chevy Malibu", "car"],
    ["camaro", "Chevy Camaro", "car"], ["corvette", "Corvette", "car"], ["colorado", "Chevy Colorado", "truck"],
    ["sierra", "GMC Sierra", "truck"], ["yukon", "GMC Yukon", "suv"], ["canyon", "GMC Canyon", "truck"], ["acadia", "GMC Acadia", "suv"], ["hummer", "Hummer", "truck"],
    ["ram", "Ram", "truck"], ["charger", "Dodge Charger", "car"], ["challenger", "Dodge Challenger", "car"], ["durango", "Dodge Durango", "suv"],
    ["grand wagoneer", "Grand Wagoneer", "suv"], ["wagoneer", "Jeep Wagoneer", "suv"], ["grand cherokee", "Jeep Grand Cherokee", "suv"], ["cherokee", "Jeep Cherokee", "suv"],
    ["wrangler", "Jeep Wrangler", "suv"], ["gladiator", "Jeep Gladiator", "truck"], ["compass", "Jeep Compass", "suv"],
    ["altima", "Nissan Altima", "car"], ["sentra", "Nissan Sentra", "car"], ["rogue", "Nissan Rogue", "suv"], ["pathfinder", "Nissan Pathfinder", "suv"],
    ["murano", "Nissan Murano", "suv"], ["armada", "Nissan Armada", "suv"], ["frontier", "Nissan Frontier", "truck"], ["titan", "Nissan Titan", "truck"],
    ["elantra", "Hyundai Elantra", "car"], ["sonata", "Hyundai Sonata", "car"], ["tucson", "Hyundai Tucson", "suv"], ["santa fe", "Hyundai Santa Fe", "suv"],
    ["palisade", "Hyundai Palisade", "suv"], ["kona", "Hyundai Kona", "suv"], ["k5", "Kia K5", "car"], ["optima", "Kia Optima", "car"], ["forte", "Kia Forte", "car"],
    ["sorento", "Kia Sorento", "suv"], ["telluride", "Kia Telluride", "suv"], ["sportage", "Kia Sportage", "suv"], ["soul", "Kia Soul", "car"],
    ["outback", "Subaru Outback", "suv"], ["forester", "Subaru Forester", "suv"], ["crosstrek", "Subaru Crosstrek", "suv"], ["impreza", "Subaru Impreza", "car"], ["wrx", "Subaru WRX", "car"],
    ["cx ?(5|50|9|90|30)", "Mazda CX-$1", "suv"], ["mazda ?3", "Mazda3", "car"], ["miata", "Mazda Miata", "car"],
    ["jetta", "VW Jetta", "car"], ["passat", "VW Passat", "car"], ["tiguan", "VW Tiguan", "suv"], ["atlas", "VW Atlas", "suv"], ["vw golf|gti", "VW Golf", "car"],
    ["x(3|5|7)", "BMW X$1", "suv"], ["(3|5|7) (series|serie)", "BMW $1 Series", "car"], ["(series|serie) (3|5|7)", "BMW $2 Series", "car"], ["g ?wagon|g ?class", "Mercedes G-Class", "suv"], ["gls", "Mercedes GLS", "suv"], ["gle|glc|glb|gla", "Mercedes SUV", "suv"],
    ["(c|e|s) ?class", "Mercedes $1-Class", "car"], ["(c|e|s|cla|cls) ?(250|300|350|400|450|500|550|43|53|63)", "Mercedes $1$2", "car"], ["sprinter", "Sprinter van", "van"], ["q(5|7|8)", "Audi Q$1", "suv"], ["a(3|4|5|6|7|8)", "Audi A$1", "car"], ["tt", "Audi TT", "car"],
    ["escalade", "Cadillac Escalade", "suv"], ["navigator", "Lincoln Navigator", "suv"], ["enclave", "Buick Enclave", "suv"],
    ["mdx", "Acura MDX", "suv"], ["rdx", "Acura RDX", "suv"], ["(rx|nx|gx|lx) ?\\d{0,3}", "Lexus $1", "suv"], ["(es|is|gs|ls) ?\\d{3}", "Lexus $1", "car"], ["lexus (es|ls|is|gs|rc|lc)\\b", "Lexus $1", "car"],
    ["cayenne", "Porsche Cayenne", "suv"], ["macan", "Porsche Macan", "suv"], ["911", "Porsche 911", "car"], ["range rover", "Range Rover", "suv"],
    ["defender", "Land Rover Defender", "suv"], ["r1t", "Rivian R1T", "truck"], ["r1s", "Rivian R1S", "suv"]
  ];
  var MAKES = ["toyota", "honda", "ford", "chevy", "chevrolet", "gmc", "dodge", "jeep", "nissan", "hyundai", "kia", "subaru", "mazda", "volkswagen", "vw",
    "bmw", "mercedes", "benz", "audi", "lexus", "acura", "infiniti", "cadillac", "lincoln", "buick", "chrysler", "tesla", "rivian", "lucid", "porsche",
    "volvo", "land rover", "jaguar", "mini cooper", "mitsubishi", "genesis", "alfa romeo", "maserati", "polestar", "ferrari", "lamborghini", "bentley", "rolls royce", "mclaren", "aston martin", "bugatti", "lotus", "koenigsegg", "pagani"];
  // Vehicle classes by language: [pattern, en label, es label, class]
  var CLASSES = [
    ["sedan|sedans", "sedan", "sedán", "car"], ["coupe", "coupe", "coupé", "car"], ["convertible", "convertible", "convertible", "car"], ["hatchback", "hatchback", "hatchback", "car"],
    // Size words on an SUV/camioneta mean the large SUV or van tier (cls "van"): "large SUV", "SUV grande", "full-size SUV", "big SUV".
    ["(large|big|full ?-?size|xl) suvs?|suvs? (grande|grandes|full ?-?size|large)", "large SUV", "SUV grande", "van"],
    ["(?<!\\b(?:large|big|full ?-?size|xl) )(?:suv|suvs|crossover)(?! (?:grande|grandes|full ?-?size|large)\\b)", "SUV", "SUV", "suv"], ["minivan|van", "van", "van", "van"],
    ["pickup|pick up|truck|trucks|troca|trocas|troque|troques|camion", "truck", "troca", "truck"],
    ["camioneta|camionetas", "SUV", "camioneta", "suv"],
    ["rv|motorhome|motor home|camper", "RV", "RV", "rv"],
    ["car|cars|ride|vehicle|vehicles|auto|autos|carro|carros|coche|coches|vehiculo|vehiculos|automovil", "car", "carro", "car"]
  ];
  // ---------- EDIT ME: exotic / high-end luxury vehicles (Sean 4:25 PM Dec 9: "charge more") ----------
  // These never get the regular "starting at" car price. The chat says they are priced higher and Sean
  // gives the exact price on a free quote. Add or remove entries here (regex pieces, normalized text:
  // lowercase, no accents). Plain BMW, Mercedes, Audi and Lexus models are NOT on this list.
  // LUXURY_FROM: Option 1 retail, exotic standard full tint, "from". Leave "" to say "priced higher" with no number.
  var LUXURY_FROM = "$465";
  // Exotic two front windows (ceramic): receptionist card $205 to $235. Stripe lists the top at $235.
  var LUXURY_FRONTS = { low: "$205", high: "$235" };
  var LUXURY = [
    "ferrari", "lamborghini", "lambo", "mclaren", "porsche", "bentley", "rolls[ -]?royce", "aston[ -]?martin",
    "maserati", "bugatti", "lotus", "koenigsegg", "pagani",
    "mercedes g[ -]?(class|wagon)", "g[ -]?wagon", "g[ -]?class", "g ?5[05]0", "g ?6[3]", "amg[ -]?gt", "maybach",
    "range[ -]?rover",
    "audi r8", "\\br8\\b",
    "bmw (i8|m8)", "\\bi8\\b", "\\bm8\\b",
    "corvette (z06|zr1)", "\\b(z06|zr1)\\b",
    "lucid( air| gravity)?",
    "exotic", "exotics", "luxury", "high[ -]?end", "supercar", "exotico", "exoticos", "de lujo", "lujo"
  ];
  // ---------- Premium brands (Option 1): BMW, Mercedes, Audi and Lexus sedans/coupes ----------
  // Sedans and coupes of these makes start at PREMIUM_SEDAN. SUVs/crossovers stay at the standard SUV price,
  // large SUVs (PREMIUM_LARGE, plus the standard large list) at the standard large-SUV price.
  // Models on the LUXURY list (G-Class, Maybach, AMG GT, R8, i8, M8) stay at LUXURY_FROM.
  var PREMIUM_SEDAN = "$305";
  var PREMIUM_MAKES = ["bmw", "mercedes", "mercedes[ -]benz", "benz", "audi", "lexus"];
  var PREMIUM_LARGE = ["bmw x7", "x7", "mercedes gls", "gls", "lexus lx", "lexus gx"];
  // ---------- Ceramic prices (Option 1, Dec 17, 2026). Revealed only after the standard price and the benefit line. ----------
  // Full-vehicle figures are "starting at" (exotic is "from"). Two front windows are a set price.
  // Windshield ceramic matches the standard windshield card: cars start at the same $160.
  var CERAMIC = {
    sedan: "$390",            // sedan / coupe
    premiumSedan: "$410",     // BMW / Mercedes / Audi / Lexus sedan or coupe
    suv: "$440",              // SUV / pickup (premium-make SUVs too)
    large: "$515",            // large SUV / van
    luxury: "$595",           // exotic / luxury, "from"
    fronts: "$205",           // two front windows
    luxuryFrontsLow: "$205",  // exotic two front windows, range
    luxuryFrontsHigh: "$235",
    windshield: "$160",          // full windshield, cars / SUVs / small-mid trucks (starting at)
    windshieldTruckLow: "$185",  // full-size truck windshield
    windshieldTruckHigh: "$210",
    windshieldHeavy: "$210"      // heavy-duty truck windshield
  };
  // ---------- Standard film prices (Option 1). Full tint is "starting at"; fronts, windshield, strip are set prices. ----------
  // These must match the sentences in fact.priceClass / fact.auto below.
  var STANDARD = {
    sedan: "$285", suv: "$340", large: "$390",   // full tint (premium-make sedans use PREMIUM_SEDAN, exotics LUXURY_FROM)
    fronts: "$160",                              // two front windows
    windshield: "$160",                          // cars, SUVs, small/midsize trucks
    windshieldFullLow: "$185", windshieldFullHigh: "$210",   // full-size trucks
    windshieldHeavy: "$210",                     // heavy-duty trucks (F-250 and bigger)
    strip: "$70",                                // windshield sun visor strip, flat
    removalFirst: "$105",                        // old tint removal, first hour
    removalExtra: "$80"                          // each additional hour
  };
  var DEPOSIT_URL = "https://buy.stripe.com/7sY6oz51s1ryfJReOid7q00";
  var TAX_EN = "Plus tax at checkout (6% in Collier County, 6.5% in Lee County).";
  var TAX_ES = "Más el impuesto al pagar (6% en el condado de Collier, 6.5% en el condado de Lee).";
  // Shade choices offered as quick replies (Sean 5:09 PM Dec 9).
  var SHADES = ["70%", "50%", "35%", "20%", "15%", "5%"];
  // Common typos, fixed before anything else reads the message.
  var TYPOS = {
    tnt: "tint", tnit: "tint", tinit: "tint", tient: "tint", tinted: "tinted", tnted: "tinted", tintd: "tinted",
    windsheild: "windshield", winshield: "windshield", windshild: "windshield", windshied: "windshield", windsheld: "windshield", windsield: "windshield", windhsield: "windshield", wndshield: "windshield",
    hw: "how", hwo: "how", mch: "much", muc: "much", mutch: "much", prise: "price", pric: "price", cst: "cost",
    gaurantee: "guarantee", garantee: "guarantee", guarentee: "guarantee", guarente: "guarantee", gurantee: "guarantee",
    warrenty: "warranty", waranty: "warranty", warrantee: "warranty", warrnty: "warranty",
    ceramik: "ceramic", ceramick: "ceramic", seramic: "ceramic", apointment: "appointment", appointmnet: "appointment", appt: "appointment",
    vehical: "vehicle", vehicel: "vehicle", vehicule: "vehicle", trck: "truck", truk: "truck", trcuk: "truck",
    wndows: "windows", windws: "windows", windos: "windows", widows: "windows", windowss: "windows",
    tahoes: "tahoe", tesls: "tesla", telsa: "tesla", hounda: "honda", toyta: "toyota", chevey: "chevy",
    polarisado: "polarizado", polarisar: "polarizar", polarizao: "polarizado", parabrisa: "parabrisas", cotisacion: "cotizacion", garantia: "garantia"
  };
  // Words typo-matching may snap to (edit distance 1 for 5-7 letters, 2 for 8+).
  var VOCAB = ["windshield", "windows", "window", "tinted", "tinting", "price", "prices", "warranty", "guarantee", "ceramic", "appointment",
    "removal", "remove", "residential", "commercial", "privacy", "storefront", "office", "vehicle", "truck", "trucks", "sedan", "legal",
    "deposit", "payment", "financing", "install", "installation", "business", "restaurant", "building", "house", "condo", "boat", "yacht",
    "estimate", "quote", "tahoe", "suburban", "silverado", "tacoma", "tundra", "wrangler", "highlander", "explorer", "expedition", "escalade",
    "tesla", "toyota", "honda", "chevy", "accord", "civic", "camry", "corolla", "cybertruck", "bronco", "mustang",
    "polarizado", "polarizar", "parabrisas", "cotizacion", "ventanas", "vidrios", "camioneta", "oficina", "negocio", "precio"];

  var TOWNS = {
    lee: ["cape coral", "fort myers", "ft myers", "bonita springs", "bonita", "estero", "sanibel", "captiva", "lehigh acres", "lehigh", "san carlos park", "fort myers beach", "pine island", "north fort myers", "matlacha"],
    collier: ["naples", "marco island", "marco", "golden gate", "immokalee", "ave maria", "everglades city", "isles of capri", "vineyards", "pelican bay", "port royal", "north naples", "east naples", "orangetree"]
  };

  // ---------- Answers, English ----------
  var en = {
    kb: {
      greet: "",
      about:
        "PerformCore installs window film on **homes, commercial buildings and vehicles** in Naples and across **Collier and Lee counties**.\nFilm helps with heat, glare, UV fading and privacy, and you don't have to replace a single window.",
      auto:
        "Yes, cars, trucks and SUVs are one of our three divisions. We do precision-cut film that blocks UV, cuts glare and keeps your interior cooler, with a clean, factory-sharp look.\nJobs we do: **full vehicle, front doors, windshield strips and old-tint removal**, priced up front by vehicle size, by appointment at our shop.",
      res:
        "Yes, residential is one of our three divisions: homes and new construction, for homeowners, builders and HOAs.\nWe measure on site and price **per square foot by the film you pick**. You can even mix films room by room if it makes sense.",
      com:
        "Yep. Offices, gyms and plazas, plus storefront glass. We schedule around your business hours, and the quote lists every window before we start.",
      mar:
        "Yes, we do marine too: **boat windshields and cabin glass**. We'll give you a free exact written quote for your boat.",
      builder:
        "We work with general contractors, builders, property managers and HOAs in Collier and Lee counties. Film goes in on your schedule, priced by square foot, with **one point of contact for the whole job**.",
      heat:
        "Yeah. Rooms that bake in the afternoon stay cooler, and the AC runs less. It also cuts glare and slows fading. Savings depend on the glass, so we measure before we promise a number.",
      heat_auto:
        "Yes. Our standard automotive film blocks UV, cuts glare and keeps your interior cooler. For the Florida sun, ceramic is the upgrade: it blocks more heat without going darker, so the cabin stays cooler and the AC works less.",
      glare:
        "Film cuts glare, so screens and TVs are easy to see even at 4 p.m. when the sun hits the glass. In a car it takes the squint out of driving.",
      uv:
        "Film blocks UV, so floors, furniture and art hold their color longer. That's one of the four main reasons people tint: heat, glare, UV fading and privacy.",
      privacy:
        "We have **daytime privacy films** for street-facing glass and storefronts. I'd rather not over-promise on night-time privacy here; tell us what you want to hide and we'll pick the right film on the quote.",
      security:
        "Security and shatter protection is something you can ask us about; it's one of the options on our quote form. I don't have film specs or ratings in front of me, so I won't promise specifics. The team can go over what's possible for your glass.",
      process:
        "We start with a site visit and measure, then a written quote before any film goes on. After the install we do a walkthrough with you.",
      guarantee:
        "Our promise: the most thorough window tint in Naples, guaranteed, or we redo it free.",
      areaYes:
        "We serve **Collier and Lee counties**, and we're based in Naples, FL.",
      contact:
        "Call **" + PHONE + "** or email " + EMAIL + ". Or give me your name and number here and the team will reach out.",
      removal:
        "Yes, old-tint removal is one of the jobs we do on vehicles. Bubbling, peeling or purple film can come off and be replaced. It is " + STANDARD.removalFirst + " for the first hour and " + STANDARD.removalExtra + " for each additional hour. " + TAX_EN + " Sean confirms the time after seeing the vehicle.",
      freeQuote:
        "Quotes are free. Tell us about the glass (home, building or vehicle) and we reply with next steps and a time to measure."
    },
    ws: { confirm: "Sean confirms the exact price on a written quote after seeing the vehicle. " + TAX_EN + " Use the free quote form and we'll lock it in.", unlisted: "The team will send a quote. Use the free quote form and we'll take it from there." },
    guarantee: ["Yeah. We meet the industry standard of 95% contamination-free film. Small specks within that are normal.",
      "If you see bubbles, peeling, lifting edges, or contamination beyond that within 30 days, bring it back and we'll redo it free. That starts once the job is paid in full."],
    filmWarranty: "Film itself is covered by the manufacturer's warranty, where offered.",
    guaranteeLead: "Here's our workmanship guarantee, the same one on this page.",
    greetChips: ["Auto", "Commercial", "Residential", "Remove tint"],
    scopeChips: ["Whole car", "Front two windows", "Windshield", "Remove old tint"],
    goalChips: ["Heat", "Glare", "Privacy", "Fading"],
    quoteChip: "Get my free quote",
    got: "got it.",
    scope: { full: "Full tint", fronts: "The two front windows", rear: "The back glass", strip: "A windshield strip", removal: "Old tint removal", sunroof: "The glass roof", sides: "The side windows" },
    on: " on your ",
    your: "Your ",
    two: "Two cars, perfect.",
    homeAck: { sliding: "Sliding glass doors", living: "Living room windows", bedroom: "Bedroom windows", kitchen: "Kitchen windows", condo: "Your condo", newbuild: "A new build", lanai: "Your lanai", skylight: "Skylights", home: "Home windows" },
    comAck: { office: "Your office", storefront: "A storefront", restaurant: "A restaurant", gym: "A gym", building: "A commercial building", business: "Your business" },
    marAck: "Your boat, got it.",
    fact: {
      auto: "Full tint starts at " + STANDARD.sedan + " for a sedan or coupe, " + STANDARD.suv + " for an SUV or pickup, and " + STANDARD.large + " for a large SUV or van. The two front windows are " + STANDARD.fronts + ". " + TAX_EN + " Sean confirms the exact price on a written quote after seeing the vehicle. Car work is by appointment at our shop.",
      removal: "We take off old tint (bubbling, peeling or purple film) and replace it. Removal is " + STANDARD.removalFirst + " for the first hour and " + STANDARD.removalExtra + " for each additional hour. " + TAX_EN + " Sean confirms the time after seeing the vehicle.",
      strip: "A windshield sun visor strip is a flat " + STANDARD.strip + ". " + TAX_EN,
      luxury: "Exotic and luxury vehicles are from " + LUXURY_FROM + ". They take extra care and time, so Sean gives you the exact price on a free quote. " + TAX_EN,
      tax: TAX_EN,
      priceClass: {
        sedan: "Price goes by vehicle size: full tint on a sedan or coupe starts at " + STANDARD.sedan + ". " + TAX_EN,
        suv: "Price goes by vehicle size: full tint on an SUV or pickup starts at " + STANDARD.suv + ". " + TAX_EN,
        large: "Price goes by vehicle size: full tint on a large SUV or van starts at " + STANDARD.large + ". " + TAX_EN,
        fronts: "The two front windows are " + STANDARD.fronts + ". " + TAX_EN
      },
      tesla: "Yes, we tint Teslas.",
      sunroof: "Sean will confirm the roof on your quote.",
      two: "Happy to do both. Each one is priced by vehicle size on your free quote.",
      dark: "We'll go over shade options with you. If you want it darker to beat the heat, ceramic film keeps it cooler without going darker.",
      heatAuto: "Our standard film blocks UV, cuts glare and keeps the interior cooler. If heat is the big one, go ceramic: it blocks more heat without going darker, so the cabin stays cooler and your AC doesn't work as hard.",
      home: "We come out and measure for free (about 20 to 30 minutes), then price it per square foot by the film you pick.",
      com: "We do offices, gyms and plazas, plus storefront glass, scheduled around your business hours, with a free site visit and a written quote that lists every window.",
      mar: "We do boat windshields and cabin glass, and your written quote is free.",
      quoteAfter: "Sean gives you the exact number on a free written quote.",
      reflective: "For homes we also do reflective film: it cuts the sun's glare and heat coming in, and gives you daytime privacy with a mirror look from outside. See it on a real job: Cooler inside, private by day, clear view out, on this page.",
      curtains: "Sean will confirm the side curtains on your quote.",
      size: "Yes, price goes by vehicle size: full tint starts at " + STANDARD.sedan + " for a sedan or coupe, " + STANDARD.suv + " for an SUV or pickup, and " + STANDARD.large + " for a large SUV or van. Sean gives you the exact price on a free quote. " + TAX_EN,
      heat: "Rooms that bake in the afternoon stay cooler, and the AC runs less.",
      glare: "Film cuts glare, so screens are easy to see even when the sun hits the glass.",
      privacy: "We have daytime privacy films for street-facing glass.",
      uv: "Film blocks UV, so floors, furniture and art hold their color longer.",
      general: "Film helps with heat, glare, UV fading and privacy.",
      ceramic: "We start you with our standard film. Want it cooler without going darker? Ceramic is the upgrade: it blocks more heat, takes strain off the AC and still blocks UV."
    },
    // Step-by-step qualify flow (Sean 5:09 PM Dec 9): vehicle, how dark, what and which shade, standard or ceramic, then the price.
    flow: {
      intro: "Sure thing. I'll ask a few quick questions so Sean can price it right.",
      ack: "Your {v}, got it. I'll price it by vehicle size once I know what you want done.",
      ymmAgain: "I need the year, make and model. Like a 2022 Toyota Tundra.",
      classAsk: "Is it a sedan or coupe, an SUV or pickup, or a large SUV or van?",
      classChips: ["Sedan or coupe", "SUV or pickup", "Large SUV or van"],
      shadeAsk: "How dark do you want to go?",
      shadeAgain: "Pick a shade, like 35%, or tell me you're not sure and Sean will go over shades with you.",
      shadeSet: "{shade}, got it.",
      shadeNone: "No problem, Sean will go over shades with you.",
      partsAsk: "What do you want done? Full car, two front windows, windshield, or old tint removal? You can give each one its own shade, like \u201cfull car 20%, windshield 35%\u201d.",
      partsChips: ["Full car", "Two front windows", "Windshield", "Remove old tint"],
      soFar: "So far: {list}.",
      moreAsk: "Anything else to add? You can also change a shade, like \u201cwindshield 35%\u201d.",
      doneChip: "That's everything",
      sameChip: "Same shade",
      partAsk: { full: "What shade for the full car?", fronts: "What shade for the two front windows?", ws: "What shade for the windshield?", rear: "What shade for the back window?", sides: "What shade for the side windows?", sunroof: "What shade for the sunroof?", strip: "What shade for the windshield strip?" },
      filmAsk: "Standard film or ceramic?",
      filmChips: ["Standard film", "Ceramic"],
      filmAgain: "Which one: standard film or ceramic? Or say \u201cboth\u201d and I'll show you both prices.",
      priceStd: "Here's your price with standard film:",
      priceCer: "Here's your price with ceramic:",
      priceQuoteOnly: "Here's what you picked:",
      total: "Total starting at {x}.", totalRange: "Total: {a} to {b}.", totalFixed: "Total: {x}.",
      closing: "Sean confirms the exact price on a free quote after seeing the vehicle. " + TAX_EN,
      from: "starts at {x}", range: "{a} to {b}", quote: "exact price on a free quote",
      shadeUnset: " (shade to decide with Sean)", at: " at {shade}",
      parts: { full: "Full car", fronts: "Two front windows", ws: "Windshield", removal: "Old tint removal", rear: "Back window", sides: "Side windows", sunroof: "Sunroof", strip: "Windshield strip" },
      stepBack: "Back to your quote: ",
      rmWhere: "Old tint removal, got it. Is it a vehicle, or a home or business?",
      rmWhereChips: ["Vehicle", "Home or business"],
      rmAgain: "Is it a vehicle, or a home or business?",
      rmVehAck: "A vehicle, got it.",
      rmHomeAck: "A home or business, got it.",
      removalLine: STANDARD.removalFirst + " for the first hour, " + STANDARD.removalExtra + " each additional hour",
      rmQuote: "Old tint removal on a vehicle is " + STANDARD.removalFirst + " for the first hour and " + STANDARD.removalExtra + " for each additional hour. " + TAX_EN + " Sean confirms the time after seeing the vehicle.",
      rmHomeQuote: "Sean gives you the exact price for removal on a free quote."
    },
    // How-to-measure video (Sean 5:32 PM Dec 9): chat button on the home and commercial paths.
    measureVideo: {
      line: "Send us your measurements, or let Sean measure for free.",
      button: "\u25b6 Watch how to measure your windows",
      close: "Close video",
      title: "How to measure your windows"
    },
    ask: {
      ymm: "What's the year, make and model?",
      scope: "Whole car, just the front two windows, the windshield, or old tint off?",
      div: "Is it for a car, a home, a business or a boat?",
      goalHome: "What's the main thing you want to fix: heat, glare, privacy or fading?",
      goalCom: "What's the main issue: heat, glare or privacy?",
      town: "What town are you in?",
      boat: "What kind of boat is it, and which glass?",
      two: "What are the two vehicles (year, make and model)?",
      name: "What's your name?",
      back: "Back to your quote: "
    },
    intakeAsk: { ymm: "What's the year, make, and model?", existing: "Any tint on it already?", shade: "How dark do you want it, or would you rather look at shades when you get here?", phone: "What's the best number?" },
    unsure: "No problem, that's what I'm here for.",
    generic: "Happy to help.",
    leadOfferVeh: "Want the exact price? Send me the year, make and model plus your name and best number, and Sean will get back to you with your free quote. Or call or text " + PHONE + " or email " + EMAIL + ".",
    leadOffer: "Want the exact price? Send me your name and best number and Sean will get back to you with your free quote. Or call or text " + PHONE + " or email " + EMAIL + ".",
    townIn: function (name, county) { return county ? name + " is in " + county + " County, so you're covered." : "Sean will confirm we cover " + name + "."; },
    fallback: ["Good one. I want you to get the right answer, so Sean will cover it.", "Call or text " + PHONE + " or email " + EMAIL + ", or use the free quote form and he'll get back to you."],
    topic: {
      complaint: ["I'm really sorry about that.", "Call or text Sean directly at " + PHONE + " or email " + EMAIL + ", or leave your name and number and Sean will call you himself.", "What's your name?"],
      hours: "We're by appointment only. Call or text Sean at " + PHONE + " or email " + EMAIL + " to set a time, or use the free quote form and he'll get back to you.",
      brands: "We start you with our standard film, which blocks UV and cuts glare. The upgrade is ceramic: it blocks more heat without going darker, so the cabin stays cooler, the AC doesn't work as hard, and you still get UV protection. Sean will match the film to your glass on your free quote. Questions before then: call or text " + PHONE + " or email " + EMAIL + ".",
      heatAmountAuto: "Our standard film blocks UV, cuts glare and keeps the interior cooler. Ceramic blocks more heat without going darker, so the cabin stays cooler and the AC works less. Exact heat numbers depend on the film, so Sean gives you those on your quote.",
      heatAmountHome: "Rooms that bake in the afternoon stay cooler, and the AC runs less. Exact heat numbers depend on the film and the glass, so Sean gives you those on your quote.",
      payment: "Sean goes over payment on your written quote. Questions: call or text " + PHONE + " or email " + EMAIL + ".",
      paymentAuto: "To hold an auto tint slot, the booking deposit is $50. It comes off the final tint price, and there's no tax on the deposit. Pay it here: " + DEPOSIT_URL,
      paymentVisit: "Measuring a home or business is free, and so is coming out to see a boat. No deposit for those visits. Sean goes over payment on your written quote. Questions: call or text " + PHONE + " or email " + EMAIL + ".",
      cure: "Keep your windows up for 3 to 5 days after the install. A little haze or small water pockets are normal while the film cures and can take up to 30 days to clear. Wait 7 days before cleaning, then use an ammonia-free cleaner and a soft cloth only.",
      duration: "It depends on the vehicle and how many windows, so Sean gives you the time when he books you. Call or text " + PHONE + " or email " + EMAIL + " if you need it sooner.",
      sameDay: "Call or text Sean at " + PHONE + " or email " + EMAIL + " and he'll tell you the next opening. Or leave your name and number here.",
      mobileAuto: "Car work is by appointment at our shop; we don't do mobile tint on vehicles. Sean sets your time when he books you. For homes and businesses, we come to you. Call or text " + PHONE + " or email " + EMAIL + " to book.",
      mobileHome: "Yes, for homes and businesses we come to you. The site visit and measure are free.",
      location: "We're based in Naples and serve Collier and Lee counties. Cars are done by appointment at our shop, and for homes and businesses we come to you. Sean sets the time with you when he books.",
      insurance: "Call Sean at " + PHONE + " or email " + EMAIL + " and he'll send you what you need.",
      other: "Window film is what we do. For anything else, call or text Sean at " + PHONE + " or email " + EMAIL + " and he'll tell you straight.",
      dealer: "Sean handles shop accounts himself. Leave your name and number and he'll call you.",
      discount: "Quotes are free and priced up front. Call or text Sean at " + PHONE + " or email " + EMAIL + " and he'll go over it with you.",
      photos: "Scroll to \"Real work on real cars, buildings and boats\" on this page to see our work.",
      reflective: "Yes, we do reflective film for homes. It cuts the sun's glare and heat coming in, and gives you daytime privacy with a mirror look from outside. See it on a real job: Cooler inside, private by day, clear view out, on this page. Price is quote only: Sean measures for free and gives you the exact number.",
      why: "Our promise: the most thorough window tint in Naples, guaranteed, or we redo it free. We measure first, put every window on a written quote, and walk the job with you after. You can see our work on this page.",
      about: "PerformCore is based in Naples and tints homes, buildings, vehicles and boats across Collier and Lee counties. For Sean's story, call or text him at " + PHONE + " or email " + EMAIL + ".",
      ballpark: "Full tint starts at " + STANDARD.sedan + " for a sedan or coupe, " + STANDARD.suv + " for an SUV or pickup, and " + STANDARD.large + " for a large SUV or van. Sean gives you the exact number on a free quote. " + TAX_EN,
      deposit: "To hold your auto tint slot, the booking deposit is $50. It comes off the final tint price, and there's no tax on the deposit. Pay it here: " + DEPOSIT_URL
    }
  };

  // ---------- Answers, Spanish ----------
  var es = {
    kb: {
      about: "PerformCore instala película para ventanas en **casas, edificios comerciales y vehículos** en Naples y en los **condados de Collier y Lee**.\nLa película ayuda con el calor, el reflejo, la decoloración por los rayos UV y la privacidad, y no tienes que cambiar ni una sola ventana.",
      res: "Sí, lo residencial es una de nuestras tres divisiones: casas y construcción nueva, para dueños de casa, constructores y asociaciones de propietarios (HOA).\nMedimos en el lugar y cobramos **por pie cuadrado, según la película que elijas**. Incluso puedes combinar películas cuarto por cuarto si tiene sentido.",
      com: "Claro. Oficinas, gimnasios y plazas, además de vitrinas de negocios. Programamos el trabajo según el horario de tu negocio, y la cotización lista cada ventana antes de empezar.",
      mar: "Sí, también hacemos trabajo marino: **parabrisas y vidrios de cabina de botes**. Te damos una cotización exacta por escrito, gratis, para tu bote.",
      builder: "Trabajamos con contratistas generales, constructores, administradores de propiedades y HOAs en los condados de Collier y Lee. La película se instala según tu calendario, con precio por pie cuadrado y **una sola persona de contacto para todo el trabajo**.",
      heat: "Sí. Los cuartos que se calientan en la tarde se mantienen más frescos y el aire acondicionado trabaja menos. También reduce el reflejo y frena la decoloración. El ahorro depende del vidrio, así que medimos antes de prometer una cifra.",
      heatAuto: "Sí. Nuestra película automotriz estándar bloquea los rayos UV, reduce el reflejo y mantiene el interior más fresco. Para el sol de Florida, la mejora es la cerámica: bloquea más calor sin ser más oscura, así que la cabina se mantiene más fresca y el aire acondicionado trabaja menos.",
      glare: "La película reduce el reflejo, así que las pantallas y los televisores se ven bien incluso a las 4 p. m., cuando el sol pega en el vidrio. En un carro quita la necesidad de entrecerrar los ojos al manejar.",
      uv: "La película bloquea los rayos UV, así que los pisos, los muebles y el arte conservan su color por más tiempo. Es una de las cuatro razones principales para polarizar: calor, reflejo, decoloración por UV y privacidad.",
      privacy: "Tenemos **películas de privacidad para el día**, para vidrios que dan a la calle y vitrinas de negocios. Prefiero no prometer de más sobre la privacidad de noche; dinos qué quieres ocultar y elegimos la película correcta en la cotización.",
      security: "Puedes preguntarnos por la seguridad y la protección contra vidrios rotos; es una de las opciones en nuestro formulario de cotización. No tengo a la mano las especificaciones ni las clasificaciones de la película, así que no voy a prometer detalles. El equipo puede explicarte lo que es posible para tus vidrios.",
      process: "Empezamos con una visita y medición, y luego te damos una cotización por escrito antes de poner nada de película. Después de la instalación hacemos una revisión final contigo.",
      removal: "Sí, quitar polarizado viejo es uno de los trabajos que hacemos en vehículos. El polarizado con burbujas, que se está despegando o que se puso morado se puede quitar y reemplazar. Cuesta " + STANDARD.removalFirst + " la primera hora y " + STANDARD.removalExtra + " cada hora adicional. " + TAX_ES + " Sean confirma el tiempo después de ver el vehículo.",
      contact: "Llama al **" + PHONE + "** o escribe a " + EMAIL + ".",
      guarantee: "Nuestra promesa: el polarizado de ventanas más completo de Naples, garantizado, o lo rehacemos gratis."
    },
    ws: { confirm: "Sean confirma el precio exacto en una cotización por escrito después de ver el vehículo. " + TAX_ES + " Usa el formulario de cotización gratis y lo dejamos fijo.", unlisted: "El equipo te enviará una cotización. Usa el formulario de cotización gratis y nosotros nos encargamos." },
    guarantee: ["Sí. Cumplimos con el estándar de la industria de 95% libre de contaminación en la película. Unas pocas motas dentro de ese margen son normales.",
      "Si ves burbujas, desprendimiento, bordes levantados o contaminación más allá de eso dentro de los 30 días, tráelo de vuelta y lo rehacemos gratis. Eso empieza cuando el trabajo está pagado en su totalidad."],
    filmWarranty: "La película en sí está cubierta por la garantía del fabricante, cuando la ofrece.",
    guaranteeLead: "Esta es nuestra garantía de mano de obra, la misma que está en esta página.",
    greetChips: ["Auto", "Comercial", "Residencial", "Quitar polarizado"],
    scopeChips: ["Todo el carro", "Las dos de enfrente", "Parabrisas", "Quitar polarizado viejo"],
    goalChips: ["Calor", "Reflejo", "Privacidad", "Decoloración"],
    quoteChip: "Quiero mi cotización gratis",
    got: "perfecto.",
    scope: { full: "Polarizado completo", fronts: "Las dos ventanas de enfrente", rear: "El vidrio de atrás", strip: "Una franja en el parabrisas", removal: "Quitar el polarizado viejo", sunroof: "El techo de vidrio", sides: "Las ventanas de los lados" },
    on: " para tu ",
    your: "Tu ",
    two: "Dos carros, perfecto.",
    homeAck: { sliding: "Las puertas corredizas", living: "Las ventanas de la sala", bedroom: "Las ventanas de la recámara", kitchen: "Las ventanas de la cocina", condo: "Tu condominio", newbuild: "Una casa nueva", lanai: "Tu lanai", skylight: "Los tragaluces", home: "Las ventanas de tu casa" },
    comAck: { office: "Tu oficina", storefront: "Una vitrina de negocio", restaurant: "Un restaurante", gym: "Un gimnasio", building: "Un edificio comercial", business: "Tu negocio" },
    marAck: "Tu bote, perfecto.",
    fact: {
      auto: "El polarizado completo empieza en " + STANDARD.sedan + " para un sedán o coupé, " + STANDARD.suv + " para una SUV o pickup y " + STANDARD.large + " para una SUV grande o van. Las dos ventanas de enfrente cuestan " + STANDARD.fronts + ". " + TAX_ES + " Sean confirma el precio exacto en una cotización por escrito después de ver el vehículo. Los carros se hacen con cita en nuestro taller.",
      removal: "Quitamos el polarizado viejo (con burbujas, despegado o morado) y lo reemplazamos. La remoción cuesta " + STANDARD.removalFirst + " la primera hora y " + STANDARD.removalExtra + " cada hora adicional. " + TAX_ES + " Sean confirma el tiempo después de ver el vehículo.",
      strip: "La franja del parabrisas (visera) cuesta " + STANDARD.strip + " fijos. " + TAX_ES,
      luxury: "Los vehículos exóticos y de lujo son desde " + LUXURY_FROM + ". Necesitan más cuidado y tiempo, así que Sean te da el precio exacto en una cotización gratis. " + TAX_ES,
      tax: TAX_ES,
      priceClass: {
        sedan: "El precio va según el tamaño del vehículo: el polarizado completo de un sedán o coupé empieza en " + STANDARD.sedan + ". " + TAX_ES,
        suv: "El precio va según el tamaño del vehículo: el polarizado completo de una SUV o pickup empieza en " + STANDARD.suv + ". " + TAX_ES,
        large: "El precio va según el tamaño del vehículo: el polarizado completo de una SUV grande o van empieza en " + STANDARD.large + ". " + TAX_ES,
        fronts: "Las dos ventanas de enfrente cuestan " + STANDARD.fronts + ". " + TAX_ES
      },
      tesla: "Sí, polarizamos Teslas.",
      sunroof: "Sean te confirma lo del techo en tu cotización.",
      two: "Con gusto hacemos los dos. Cada uno se cotiza según el tamaño del vehículo, gratis.",
      dark: "Vemos contigo las opciones de tono. Si lo quieres más oscuro por el calor, la película cerámica lo mantiene más fresco sin ser más oscura.",
      heatAuto: "Nuestra película estándar bloquea los rayos UV, reduce el reflejo y mantiene el interior más fresco. Si el calor es lo principal, ve por la cerámica: bloquea más calor sin ser más oscura, así que la cabina se mantiene más fresca y el aire acondicionado trabaja menos.",
      home: "Vamos a medir gratis (unos 20 a 30 minutos) y el precio es por pie cuadrado según la película que elijas.",
      com: "Hacemos oficinas, gimnasios y plazas, además de vitrinas de negocios, según el horario de tu negocio, con visita gratis y una cotización por escrito que lista cada ventana.",
      mar: "Hacemos parabrisas y vidrios de cabina de botes, y la cotización por escrito es gratis.",
      quoteAfter: "Sean te da el número exacto en una cotización gratis por escrito.",
      reflective: "Para casas también tenemos película reflectiva: reduce el reflejo y el calor del sol que entra, y te da privacidad de día con un acabado de espejo por fuera. Míralo en un trabajo real: Más fresco adentro, privacidad de día y la vista siempre clara, en esta página.",
      curtains: "Sean te confirma lo de las cortinas laterales en tu cotización.",
      size: "Sí, el precio va según el tamaño del vehículo: el polarizado completo empieza en " + STANDARD.sedan + " para un sedán o coupé, " + STANDARD.suv + " para una SUV o pickup y " + STANDARD.large + " para una SUV grande o van. Sean te da el precio exacto en una cotización gratis. " + TAX_ES,
      heat: "Los cuartos que se calientan en la tarde se mantienen más frescos y el aire acondicionado trabaja menos.",
      glare: "La película reduce el reflejo, así que las pantallas se ven bien aunque el sol pegue en el vidrio.",
      privacy: "Tenemos películas de privacidad para el día, para vidrios que dan a la calle.",
      uv: "La película bloquea los rayos UV, así que los pisos, los muebles y el arte conservan su color por más tiempo.",
      general: "La película ayuda con el calor, el reflejo, la decoloración por UV y la privacidad.",
      ceramic: "Empezamos con nuestra película estándar. ¿La quieres más fresca sin que sea más oscura? La mejora es la cerámica: bloquea más calor, le quita trabajo al aire acondicionado y sigue bloqueando los rayos UV."
    },
    // Flujo paso a paso (Sean 5:09 PM Dec 9): vehículo, tono, qué y con qué tono, estándar o cerámica, y al final el precio.
    flow: {
      intro: "Claro. Te hago unas preguntas rápidas para que Sean te dé bien el precio.",
      ack: "Tu {v}, perfecto. Te lo cotizo según el tamaño del vehículo cuando sepa qué quieres hacer.",
      ymmAgain: "Necesito el año, la marca y el modelo. Por ejemplo, una Toyota Tundra 2022.",
      classAsk: "¿Es un sedán o coupé, una SUV o pickup, o una SUV grande o van?",
      classChips: ["Sedán o coupé", "SUV o pickup", "SUV grande o van"],
      shadeAsk: "¿Qué tan oscuro lo quieres?",
      shadeAgain: "Elige un tono, como 35%, o dime que no estás seguro y Sean lo ve contigo.",
      shadeSet: "{shade}, perfecto.",
      shadeNone: "No hay problema, Sean ve los tonos contigo.",
      partsAsk: "¿Qué quieres hacer? ¿El carro completo, las dos ventanas de enfrente, el parabrisas, o quitar polarizado viejo? Puedes darle un tono distinto a cada uno, por ejemplo \u201ccarro completo 20%, parabrisas 35%\u201d.",
      partsChips: ["Carro completo", "Dos ventanas de enfrente", "Parabrisas", "Quitar polarizado viejo"],
      soFar: "Hasta ahora: {list}.",
      moreAsk: "¿Algo más? También puedes cambiar un tono, como \u201cparabrisas 35%\u201d.",
      doneChip: "Eso es todo",
      sameChip: "El mismo tono",
      partAsk: { full: "¿Qué tono para el carro completo?", fronts: "¿Qué tono para las dos ventanas de enfrente?", ws: "¿Qué tono para el parabrisas?", rear: "¿Qué tono para el vidrio de atrás?", sides: "¿Qué tono para las ventanas de los lados?", sunroof: "¿Qué tono para el techo de vidrio?", strip: "¿Qué tono para la franja del parabrisas?" },
      filmAsk: "¿Película estándar o cerámica?",
      filmChips: ["Película estándar", "Cerámica"],
      filmAgain: "¿Cuál prefieres: película estándar o cerámica? O di \u201cambas\u201d y te muestro los dos precios.",
      priceStd: "Este es tu precio con película estándar:",
      priceCer: "Este es tu precio con cerámica:",
      priceQuoteOnly: "Esto es lo que elegiste:",
      total: "Total desde {x}.", totalRange: "Total: entre {a} y {b}.", totalFixed: "Total: {x}.",
      closing: "Sean confirma el precio exacto en una cotización gratis después de ver el vehículo. " + TAX_ES,
      from: "empieza en {x}", range: "entre {a} y {b}", quote: "precio exacto en una cotización gratis",
      shadeUnset: " (tono por definir con Sean)", at: " al {shade}",
      parts: { full: "Carro completo", fronts: "Dos ventanas de enfrente", ws: "Parabrisas", removal: "Quitar polarizado viejo", rear: "Vidrio de atrás", sides: "Ventanas de los lados", sunroof: "Techo de vidrio", strip: "Franja del parabrisas" },
      stepBack: "Volviendo a tu cotización: ",
      rmWhere: "Quitar el polarizado viejo, perfecto. ¿Es para un vehículo, o para una casa o negocio?",
      rmWhereChips: ["Vehículo", "Casa o negocio"],
      rmAgain: "¿Es para un vehículo, o para una casa o negocio?",
      rmVehAck: "Un vehículo, perfecto.",
      rmHomeAck: "Una casa o negocio, perfecto.",
      removalLine: STANDARD.removalFirst + " la primera hora, " + STANDARD.removalExtra + " cada hora adicional",
      rmQuote: "Quitar el polarizado viejo de un vehículo cuesta " + STANDARD.removalFirst + " la primera hora y " + STANDARD.removalExtra + " cada hora adicional. " + TAX_ES + " Sean confirma el tiempo después de ver el vehículo.",
      rmHomeQuote: "Sean te da el precio exacto de la remoción en una cotización gratis."
    },
    measureVideo: {
      line: "Mándanos tus medidas, o deja que Sean mida gratis.",
      button: "\u25b6 Mira cómo medir tus ventanas",
      close: "Cerrar video",
      title: "Cómo medir tus ventanas"
    },
    ask: {
      ymm: "¿De qué año, marca y modelo es?",
      scope: "¿Todo el carro, solo las dos ventanas de enfrente, el parabrisas, o quitar polarizado viejo?",
      div: "¿Es para un carro, una casa, un negocio o un bote?",
      goalHome: "¿Qué es lo principal que quieres resolver: calor, reflejo, privacidad o decoloración?",
      goalCom: "¿Cuál es el problema principal: calor, reflejo o privacidad?",
      town: "¿En qué ciudad estás?",
      boat: "¿Qué tipo de bote es y qué vidrios?",
      two: "¿Cuáles son los dos vehículos (año, marca y modelo)?",
      name: "¿Cómo te llamas?",
      back: "Volviendo a tu cotización: "
    },
    intakeAsk: { ymm: "¿Cuál es el año, la marca y el modelo?", existing: "¿Ya tiene algún polarizado?", shade: "¿Qué tan oscuro lo quieres, o prefieres ver los tonos cuando llegues?", phone: "¿Cuál es el mejor número?" },
    unsure: "No hay problema, para eso estoy.",
    generic: "Con gusto te ayudo.",
    leadOfferVeh: "¿Quieres el precio exacto? Mándame el año, marca y modelo, más tu nombre y tu mejor número, y Sean te contacta con tu cotización gratis. O llama o manda texto al " + PHONE + " o escribe a " + EMAIL + ".",
    leadOffer: "¿Quieres el precio exacto? Mándame tu nombre y tu mejor número y Sean te contacta con tu cotización gratis. O llama o manda texto al " + PHONE + " o escribe a " + EMAIL + ".",
    townIn: function (name, county) { return county ? name + " está en el condado de " + county + ", así que sí te cubrimos." : "Sean te confirma si cubrimos " + name + "."; },
    fallback: ["Buena pregunta. Quiero que tengas la respuesta correcta, así que Sean te la da.", "Llama o manda texto al " + PHONE + " o escribe a " + EMAIL + ", o usa el formulario de cotización gratis y él te contacta."],
    topic: {
      complaint: ["Lo siento mucho.", "Llama o manda texto a Sean directamente al " + PHONE + " o escribe a " + EMAIL + ", o déjame tu nombre y número y Sean te llama él mismo.", "¿Cómo te llamas?"],
      hours: "Trabajamos solo con cita. Llama o manda texto a Sean al " + PHONE + " o escribe a " + EMAIL + " para apartar una hora, o usa el formulario de cotización gratis y él te contacta.",
      brands: "Empezamos con nuestra película estándar, que bloquea los rayos UV y reduce el reflejo. La mejora es la cerámica: bloquea más calor sin ser más oscura, así que la cabina se mantiene más fresca, el aire acondicionado trabaja menos y sigues protegido de los rayos UV. Sean escoge la película para tu vidrio en tu cotización gratis. Preguntas antes: llama o manda texto al " + PHONE + " o escribe a " + EMAIL + ".",
      heatAmountAuto: "Nuestra película estándar bloquea los rayos UV, reduce el reflejo y mantiene el interior más fresco. La cerámica bloquea más calor sin ser más oscura, así que la cabina se mantiene más fresca y el aire acondicionado trabaja menos. Las cifras exactas de calor dependen de la película, así que Sean te las da en tu cotización.",
      heatAmountHome: "Los cuartos que se calientan en la tarde se mantienen más frescos y el aire acondicionado trabaja menos. Las cifras exactas dependen de la película y del vidrio, así que Sean te las da en tu cotización.",
      payment: "Sean te explica el pago en tu cotización por escrito. Preguntas: llama o manda texto al " + PHONE + " o escribe a " + EMAIL + ".",
      paymentAuto: "Para apartar una cita de polarizado de auto, el depósito es de $50. Se descuenta del precio final del polarizado, y el depósito no lleva impuesto. Págalo aquí: " + DEPOSIT_URL,
      paymentVisit: "Medir una casa o un negocio es gratis, y también ir a ver un bote. Esas visitas no llevan depósito. Sean te explica el pago en tu cotización por escrito. Preguntas: llama o manda texto al " + PHONE + " o escribe a " + EMAIL + ".",
      cure: "No bajes las ventanas por 3 a 5 días después de la instalación. Un poco de neblina o pequeñas bolsitas de agua son normales mientras la película se cura y pueden tardar hasta 30 días en desaparecer. Espera 7 días antes de limpiar, y luego usa solo un limpiador sin amoníaco y un paño suave.",
      duration: "Depende del vehículo y de cuántas ventanas, así que Sean te da el tiempo cuando te agenda. Llama o manda texto al " + PHONE + " o escribe a " + EMAIL + " si lo necesitas antes.",
      sameDay: "Llama o manda texto a Sean al " + PHONE + " o escribe a " + EMAIL + " y te dice cuándo hay espacio. O déjame tu nombre y número aquí.",
      mobileAuto: "Los carros se hacen con cita en nuestro taller; no hacemos polarizado móvil para vehículos. Sean te da la hora cuando te agenda. Para casas y negocios, vamos nosotros. Llama o manda texto al " + PHONE + " o escribe a " + EMAIL + " para agendar.",
      mobileHome: "Sí, para casas y negocios vamos nosotros. La visita y la medición son gratis.",
      location: "Estamos en Naples y cubrimos los condados de Collier y Lee. Los carros se hacen con cita en nuestro taller, y para casas y negocios vamos nosotros. Sean acuerda la hora contigo cuando te agenda.",
      insurance: "Llama a Sean al " + PHONE + " o escribe a " + EMAIL + " y te manda lo que necesites.",
      other: "Lo nuestro es la película para ventanas. Para cualquier otra cosa, llama o manda texto a Sean al " + PHONE + " o escribe a " + EMAIL + " y te dice claro.",
      dealer: "Sean maneja las cuentas de talleres él mismo. Déjame tu nombre y número y te llama.",
      discount: "Las cotizaciones son gratis y con precio por adelantado. Llama o manda texto a Sean al " + PHONE + " o escribe a " + EMAIL + " y lo ven juntos.",
      photos: "Baja a \"Trabajo real en carros, edificios y botes de verdad\" en esta página para ver nuestro trabajo.",
      reflective: "Sí, tenemos película reflectiva para casas. Reduce el reflejo y el calor del sol que entra, y te da privacidad de día con un acabado de espejo por fuera. Míralo en un trabajo real: Más fresco adentro, privacidad de día y la vista siempre clara, en esta página. El precio es solo por cotización: Sean mide gratis y te da el número exacto.",
      why: "Nuestra promesa: el polarizado de ventanas más completo de Naples, garantizado, o lo rehacemos gratis. Medimos primero, ponemos cada ventana en una cotización por escrito y revisamos el trabajo contigo al final. Puedes ver nuestro trabajo en esta página.",
      about: "PerformCore está en Naples y polariza casas, edificios, vehículos y botes en los condados de Collier y Lee. Para conocer más de Sean, llámalo o mándale texto al " + PHONE + " o escribe a " + EMAIL + ".",
      ballpark: "El polarizado completo empieza en " + STANDARD.sedan + " para un sedán o coupé, " + STANDARD.suv + " para una SUV o pickup y " + STANDARD.large + " para una SUV grande o van. Sean te da el número exacto en una cotización gratis. " + TAX_ES,
      deposit: "Para apartar tu cita de polarizado de auto, el depósito es de $50. Se descuenta del precio final del polarizado, y el depósito no lleva impuesto. Págalo aquí: " + DEPOSIT_URL
    }
  };

  // ---------- Learned additions (written nightly by the chat review, regression-tested before they go live) ----------
  // chat-learned.js only ever holds: typo fixes, vehicle names mapped to the existing classes, and paraphrases of
  // questions this file already answers. It never holds a price, policy, warranty term or promise. See site-chat/learn/.
  var LEARNED = null;
  try {
    if (typeof module === "object" && module.exports && typeof require === "function") LEARNED = require("./chat-learned.js");
    else if (typeof PCChatLearned !== "undefined") LEARNED = PCChatLearned;
  } catch (e) { LEARNED = null; }
  var REWRITES = [];
  if (LEARNED) {
    var okCls = { car: 1, suv: 1, truck: 1, hd: 1, van: 1, rv: 1 };
    Object.keys(LEARNED.typos || {}).forEach(function (k) { if (!TYPOS[k]) TYPOS[k] = LEARNED.typos[k]; });
    (LEARNED.vehicles || []).forEach(function (v) { if (v && v.length === 3 && okCls[v[2]]) VEHICLES.push([v[0], v[1], v[2]]); });
    (LEARNED.rewrites || []).forEach(function (r) {
      try { if (r && r.re && r.to && (r.lang === "en" || r.lang === "es")) REWRITES.push({ lang: r.lang, re: new RegExp(r.re, "i"), to: String(r.to) }); } catch (e) {}
    });
  }

  return { REWRITES: REWRITES, PHONE: PHONE, EMAIL: EMAIL, VEHICLES: VEHICLES, MAKES: MAKES, LUXURY: LUXURY, LUXURY_FROM: LUXURY_FROM, LUXURY_FRONTS: LUXURY_FRONTS, PREMIUM_SEDAN: PREMIUM_SEDAN, PREMIUM_MAKES: PREMIUM_MAKES, PREMIUM_LARGE: PREMIUM_LARGE, CERAMIC: CERAMIC, STANDARD: STANDARD, SHADES: SHADES, CLASSES: CLASSES, TYPOS: TYPOS, VOCAB: VOCAB, TOWNS: TOWNS, en: en, es: es };
});

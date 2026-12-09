/* PerformCore helper: rule-based retrieval bot over a small knowledge base.
   Every fact below comes from performcoregroup.com (live site, checked 2026-12-03)
   or from Florida Statutes 316.2952-316.2955 (window tint law).
   The only dollar prices it may quote are full windshield tint. Every other price
   is a quote from the team. Windshield answers never cite Florida tint rules.
   Works in the browser and in Node (for tests). No network calls. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.PCBot = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var PHONE = "(239) 296-9853";
  var EMAIL = "hello@performcoregroup.com";

  // ---------- Knowledge base (facts only) ----------
  var KB = {
    greet: "",
    about:
      "PerformCore installs window film on **homes, commercial buildings and vehicles** in Naples and across **Collier and Lee counties**.\nFilm helps with heat, glare, UV fading and privacy, and you don't have to replace a single window.",
    auto:
      "Yes, cars, trucks and SUVs are one of our three divisions. We do precision-cut film that blocks UV, cuts glare and keeps your interior cooler, with a clean, factory-sharp look.\nJobs we do: **full vehicle, front doors, windshield strips and old-tint removal**, priced up front by vehicle size.",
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
      "Yes. Our automotive film blocks UV, cuts glare and keeps your interior cooler, which matters a lot in the Florida sun.",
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
      "Yes, old-tint removal is one of the jobs we do on vehicles. Bubbling, peeling or purple film can come off and be replaced. Tell us the vehicle and we'll quote it.",
    freeQuote:
      "Quotes are free. Tell us about the glass (home, building or vehicle) and we reply with next steps and a time to measure."
  };

  // Things the site does NOT say. We never guess.
  var DEFER = {
    warranty: "warranty",
    brands: "which film brands and types we use",
    hours: "our hours",
    payment: "payment and deposits",
    timing: "exact scheduling and how long your job will take",
    pricing_detail: "an exact price"
  };

  // ---------- Helpers ----------
  function norm(s) {
    return " " + String(s || "").toLowerCase().replace(/[\u2019']/g, "'").replace(/[^a-z0-9%$'\/.\- ]+/g, " ").replace(/\s+/g, " ").trim() + " ";
  }
  function has(t, re) { return re.test(t); }

  var SVC = {
    auto: /\b(car|cars|truck|trucks|suv|suvs|vehicle|vehicles|sedan|coupe|van|minivan|jeep|tesla|windshield|front doors?|doors|auto|automotive|toyota|ford|chevy|honda|bmw|mercedes|audi|lexus|dodge|ram|f-?150|mustang|corvette|camaro|rv|motorcycle|driving|drive|dashboard)\b/,
    res: /\b(home|homes|house|houses|residential|condo|condos|apartment|villa|lanai|patio|sliding|bedroom|living room|kitchen|my windows|hoa|new construction|pool|garage door)\b/,
    mar: /\b(boat|boats|marine|yacht|yachts|vessel|pontoon|cabin cruiser)\b/,
    com: /\b(office|offices|commercial|storefront|store|shop|restaurant|gym|plaza|tenant|tenants|retail|business|building|salon|clinic|warehouse|property manager)\b/
  };
  function svcOf(t) {
    var hit = [];
    ["mar", "auto", "res", "com"].forEach(function (k) { if (SVC[k].test(t)) hit.push(k); });
    return hit.length === 1 ? hit[0] : (hit[0] || null);
  }

  var LEE = ["cape coral", "fort myers", "ft myers", "ft. myers", "bonita springs", "bonita", "estero", "sanibel", "captiva", "lehigh acres", "lehigh", "san carlos park", "fort myers beach", "pine island", "north fort myers", "matlacha", "lee county"];
  var COLLIER = ["naples", "marco island", "marco", "golden gate", "immokalee", "ave maria", "everglades city", "isles of capri", "vineyards", "pelican bay", "collier county", "collier", "port royal", "olde naples", "north naples", "east naples", "orangetree", "orange tree"];
  var OUTSIDE = ["miami", "tampa", "orlando", "sarasota", "charlotte county", "port charlotte", "punta gorda", "fort lauderdale", "ft lauderdale", "west palm", "palm beach", "jacksonville", "key west", "keys", "broward", "dade", "hendry", "labelle", "clewiston", "venice", "st pete", "st. pete", "atlanta", "georgia", "texas", "new york"];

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
    if (p && p.kind === "lee") return "Yes! " + cap(p.name) + (p.name === "lee county" ? "" : " is in Lee County") + ", and we serve **Collier and Lee counties** from our base in Naples.";
    if (p && p.kind === "collier") return "Yes! " + cap(p.name) + (p.name === "collier county" ? "" : " is in Collier County") + ", and we serve **Collier and Lee counties** from our base in Naples.";
    if (p && p.kind === "out") return "We cover **Collier and Lee counties** (Naples, Fort Myers, Cape Coral and around). " + cap(p.name) + " sounds outside that, so I can't promise it. Call " + PHONE + " and ask the team, they can confirm.";
    return "We serve **Collier and Lee counties**, based in Naples, FL. Tell me your town and I'll tell you if we cover it.";
  }

  // Florida tint law (FS 316.2952-2955). General info only.
  var LAW_BASE =
    "Front side windows have to let at least 28% of the light through. The back and rear are 15% on cars, and 6% on SUVs, trucks and vans.";

  function lawAnswer(t, raw) {
    var nums = [];
    var m, re = /(\d{1,2})\s*(%|percent|pct)/g;
    while ((m = re.exec(t))) nums.push(parseInt(m[1], 10));
    if (!nums.length) { var m2 = t.match(/\b(5|8|10|15|20|25|28|30|35|40|50|70)\b(?!\d)/); if (m2 && /(tint|shade|dark|legal|limo|film|%)/.test(t)) nums.push(parseInt(m2[1], 10)); }
    if (/(ticket|pulled over|police|cop|fine|inspection|sticker|label|certif)/.test(t) && !nums.length)
      return "Too-dark tint is a non-moving traffic infraction, basically a ticket. What are you driving?";
    if (/(reflect|mirror|chrome|metal)/.test(t) && !nums.length)
      return "Florida caps reflectivity at 25% on the front sides and 35% on the back. Really mirror-looking film is out.";
    if (/(medical|exempt)/.test(t))
      return "Florida does have a medical exemption, but it goes through the state, not through us. Otherwise it's 28% on the front sides, 15% on the back of a car, and 6% on an SUV, truck or van.";
    if (nums.length) {
      var n = nums[0];
      var lines = [];
      var rear = /(truck|suv|van|pickup|minivan|jeep|crossover|tahoe|suburban|explorer|f-?150|highlander)/.test(t) ? "suv" : (/(sedan|coupe|car|tesla|accord|camry|civic|mustang|corvette|camaro)/.test(t) ? "car" : null);
      if (n >= 28) lines.push("**" + n + "%** meets Florida's minimums on every window of any vehicle (front sides need at least 28%).");
      else {
        lines.push("**" + n + "%** is darker than Florida allows for **front side windows** (minimum 28%, with a ±3% tolerance).");
        if (rear === "suv") lines.push(n >= 6 ? "On an **SUV, truck or van**, " + n + "% is OK on the back sides and rear glass (minimum 6%)." : "It's also below the 6% minimum for the back of an SUV, truck or van.");
        else if (rear === "car") lines.push(n >= 15 ? "On a **car**, " + n + "% is OK on the back sides and rear glass (minimum 15%)." : "On a car it's also below the 15% minimum for back sides and rear glass.");
        else lines.push("Behind the driver it's 15% on cars and 6% on SUVs, trucks and vans, so " + n + "% " + (n >= 15 ? "works on the back of any vehicle." : n >= 6 ? "works on the back of an SUV, truck or van, but not a car." : "is too dark even for the back."));
      }
      return lines.join(" ");
    }
    return LAW_BASE;
  }

  // Full windshield prices only. These answers never cite Florida tint rules.
  var WS_CONFIRM = "The final price is confirmed when you request a quote. Use the free quote form and we'll lock it in.";
  var WS_UNLISTED = "The team will send a quote. Use the free quote form and we'll take it from there.";

  function asksWindshield(t) { return /\b(windshields?|windscreens?)\b/.test(t); }

  function windshieldTier(t) {
    if (/\b(f-?\s?(2[5-9]\d|[3-9]\d\d)|[2-9]500|super duty|heavy[- ]duty|dually|duallie)\b/.test(t)) return "heavy";
    if (/\b(f-?\s?150|1500|tundra|titan|full[- ]size)\b/.test(t)) return "full";
    if (/\b(silverado|sierra|ram)\b/.test(t)) return "truck";
    if (/\b(tacoma|colorado|canyon|ranger|frontier|ridgeline|gladiator|mid-?size|compact truck|small truck|car|cars|sedan|coupe|suv|crossover|minivan|van|tesla|civic|accord|camry|corolla|mustang|camaro|corvette|wrangler|4runner|rav4|cr-?v|pilot|highlander|explorer|tahoe|suburban|escalade)\b/.test(t)) return "regular";
    if (/\b(trucks?|pickups?)\b/.test(t)) return "truck";
    if (/\b(19|20)\d{2}\b/.test(t) || /\b(toyota|honda|bmw|mercedes|audi|lexus|hyundai|kia|subaru|mazda|volkswagen|porsche|acura|infiniti|volvo)\b/.test(t)) return "regular";
    return "unknown";
  }

  function windshieldCopy(t, label) {
    var strip = /\b(strip|eyebrow|visor)\b/.test(t) && !/\b(full|whole|entire)\b/.test(t);
    var tier = windshieldTier(t);
    var yours = label ? "your " + label : "";
    var price;
    if (tier === "heavy") price = yours ? "A full windshield on " + yours + " is **$200**." : "A full windshield on a heavy-duty truck (F-250, 2500 and bigger) is **$200**.";
    else if (tier === "full") price = yours ? "A full windshield on " + yours + " is **$175 to $200**, depending on the truck." : "A full windshield on a full-size truck is **$175 to $200**, depending on the truck.";
    else if (tier === "regular") price = yours ? "A full windshield on " + yours + " is **$150**." : "A full windshield on a car, SUV, or small or midsize truck is **$150**.";
    else if (tier === "truck") price = "For trucks, a full windshield is **$150** on a small or midsize truck, **$175 to $200** on a full-size truck (depending on the truck), and **$200** on a heavy-duty truck (F-250, 2500 and bigger).";
    else price = "A full windshield is **$150** on cars, SUVs, and small or midsize trucks. Full-size trucks are **$175 to $200**, depending on the truck. Heavy-duty trucks (F-250, 2500 and bigger) are **$200**.";
    if (strip) price += " That's the full windshield. I don't have a separate number for a strip only.";
    return price + "\n\n" + WS_CONFIRM;
  }

  // ---------- Intent scoring ----------
  var INTENTS = [
    { id: "greet", w: [[/^ (hi|hello|hey|yo|hiya|howdy|good (morning|afternoon|evening)|sup) ?(there|pc|performcore)? $/, 6]] },
    { id: "thanks", w: [[/\b(thanks|thank you|thx|appreciate|awesome|perfect|great|cool)\b/, 3]] },
    { id: "bye", w: [[/\b(bye|goodbye|see ya|later|that's all|that is all|no more)\b/, 4]] },
    { id: "whoareyou", w: [[/\b(are you|r u) (a |an )?(bot|ai|robot|real|human|person|chatgpt|machine)\b/, 6], [/\bwho (are|r) you\b|\bwhat are you\b|\byour name\b/, 5], [/\bwho am i (talking|speaking|chatting)\b/, 6]] },
    { id: "callback", w: [[/\b(call me|call me back|text me|have someone call|someone call|reach out to me|get back to me|contact me|schedule|book|appointment|set up|set me up|sign me up|come out|send someone|come by|come look|come measure|estimate at|free estimate|i want to (get|book|schedule|do|tint)|i'?d like to (get|book|schedule|tint)|let'?s do it|get started)\b/, 4]] },
    { id: "contact", w: [[/\b(phone number|your number|email address|your email|contact (info|information|you)|how (do|can) i (reach|contact|call)|where are you located|your address|street address|shop address|walk in|walk-in|stop by|drop by|showroom)\b/, 5]] },
    { id: "price", w: [[/\b(how much|price|prices|pricing|cost|costs|costing|quote|estimate|rates?|charge|cheap|cheaper|affordable|expensive|budget|per square foot|per sq|sq ?ft|ballpark|starting at|starting from|\$)\b|\$/, 5], [/\bwhat('s| is| are) (the )?(price|cost|rate)/, 3]] },
    { id: "law", w: [[/\b(legal|illegal|law|laws|ticket|tickets|vlt|limo|pulled over|police|cop|cops|inspection|compliance|allowed|florida|florida's|fl law|state law|regulation|how dark|darkest|too dark|medical exemption|exemption|reflective|mirror|%|percent)\b|%/, 5], [/\b(what|which) (tint|shade|percent|percentage)\b/, 3]] },
    { id: "heat", w: [[/\b(cool|cooler|cooling|heat|hot|ac|a\/c|air condition\w*|energy|electric|electric bill|utility|sun|sunny|warm|temperature|baking|sweat\w*|infrared|ir rejection)\b/, 4], [/\b(really|actually) (work|help|cool|make a difference)\b|\bworth it\b|\bdoes it work\b|\bdoes (window )?(film|tint) (work|help)\b/, 3]] },
    { id: "glare", w: [[/\b(glare|squint\w*|reflection|tv|screen|screens|bright|blinding)\b/, 5]] },
    { id: "uv", w: [[/\b(uv|fade|fading|faded|sun damage|furniture|floors?|flooring|art|artwork|rug|rugs|skin|cancer|bleach\w*)\b/, 5]] },
    { id: "privacy", w: [[/\b(privacy|private|see in|see into|look in|looking in|nosy|neighbors?|peek\w*|frosted|one way|one-way|see through)\b/, 5]] },
    { id: "security", w: [[/\b(security|shatter|shatterproof|break in|break-in|burglar\w*|hurricane|impact|safety film|storm|smash|bullet|crime|intruder|glass break\w*)\b/, 5]] },
    { id: "removal", w: [[/\b(remove|removal|removing|take off|strip off|peel\w*|bubbl\w*|old tint|purple|replace (my )?tint|redo|re-?tint)\b/, 5]] },
    { id: "process", w: [[/\b(how does (it|this|a job|the process) work|how do you|what('s| is) the process|process|steps|what happens|walk me through|how it works|install(ed|ation|ing)?|walkthrough|site visit|measure|measuring|cure|curing|care|clean(ing)?|how does it work|how do jobs? work|what to expect)\b/, 4]] },
    { id: "timing", w: [[/\b(how long|how fast|how soon|when can|availability|available|turnaround|same day|same-day|today|tomorrow|this week|next week|asap|rush|take all day|wait time|lead time|time frame|timeframe|come out)\b/, 4]] },
    { id: "area", w: [[/\b(area|areas|serve|serving|service area|do you (come|go|travel|work|cover|service|tint)|come to|travel to|mobile|located|location|county|counties|collier|lee|nearby|near me|cape coral|fort myers|ft\.? myers|bonita|naples|marco|estero|sanibel|lehigh|immokalee|miami|tampa|orlando|sarasota)\b/, 4]] },
    { id: "warranty", w: [[/\b(warranty|warranties|guarantee|guaranteed|lifetime|covered|coverage)\b/, 6]] },
    { id: "brands", w: [[/\b(brand|brands|xpel|llumar|3m|suntek|ceramic|carbon|film type|types of film|which film|what film|kind of film|quality|nano|hybrid|dyed|metallized|spectral|madico|huper|vlt options|shades? (do|are)|what shades)\b/, 5]] },
    { id: "hours", w: [[/\b(hours|open|opens|closed|close|weekend|weekends|sunday|saturday|monday|friday|business hours|what time)\b/, 4]] },
    { id: "payment", w: [[/\b(pay|payment|payments|deposit|financing|finance|cash|credit card|zelle|venmo|insurance|check|invoice)\b/, 5]] },
    { id: "builder", w: [[/\b(builder|builders|contractor|contractors|developer|developers|new construction|property manager|property managers|hoa|hoas|spec it|gc|general contractor|multi-?family|community)\b/, 5]] },
    { id: "services", w: [[/\b(what do you (do|offer|sell|install)|services|what services|what can you|tell me about|what is performcore|who is performcore|about (you|performcore)|what kind|what types? of)\b/, 4]] },
    { id: "yes", w: [[/^ (yes|yeah|yep|yup|sure|ok|okay|please|sounds good|do it|go ahead|absolutely|definitely|y|yes please|let's do it|lets do it) ?(please|thanks|thank you)? $/, 6]] },
    { id: "no", w: [[/^ (no|nope|nah|no thanks|not now|not yet|maybe later|skip|cancel|never mind|nevermind|stop) ?(thanks|thank you)? $/, 6]] }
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
  function extractName(raw) {
    var s = String(raw || "").replace(/[\d()+\-.]{7,}/g, " ").replace(/\s+/g, " ").trim();
    s = s.replace(/^(hi|hello|hey)[, ]+/i, "").replace(/^(my name is|my name's|name is|name's|i am|i'm|im|it's|its|this is|call me|you can call me|the name is)\s+/i, "");
    s = s.replace(/[,.!?]+$/g, "").replace(/\b(and|my (number|phone) is|phone|number)\b.*$/i, "").trim();
    if (!s || s.length > 40 || /\?/.test(s)) return null;
    var words = s.split(" ");
    if (words.length > 4) return null;
    if (!/^[A-Za-z][A-Za-z.'\- ]*$/.test(s)) return null;
    return s.replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); });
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
    return ["Hey! I'm " + personaName() + ".", "What are you looking to get tinted?"];
  }
  function bubbles(parts, quick) {
    var list = [];
    for (var i = 0; i < parts.length; i++) if (parts[i] && String(parts[i]).trim()) list.push(String(parts[i]).trim());
    return { text: list.join("\n\n"), messages: list, quick: quick || [] };
  }
  // ---------- The bot ----------
  function create() {
    var ctx = {
      svc: null, awaiting: null, topics: [], vehicle: null, job: null,
      lead: null, // {step:'name'|'phone', name, phone}
      offered: false, leadsSaved: 0
    };

    function interest() {
      var base = ctx.svc === "auto" ? "Automotive" : ctx.svc === "res" ? "Residential" : ctx.svc === "com" ? "Commercial" : ctx.svc === "mar" ? "Marine" : "General";
      var extra = [];
      if (ctx.vehicle) extra.push(ctx.vehicle);
      if (ctx.job) extra.push(ctx.job);
      return base + (extra.length ? " (" + extra.join(", ") + ")" : "") + " quote request";
    }
    function topicNote() { return ctx.topics.slice(-6).join(", "); }
    function touch(topic) { if (ctx.topics.indexOf(topic) < 0) ctx.topics.push(topic); }

    function quickAfter(extra) {
      return extra || ["Get my exact quote"];
    }

    function startLead(prefix) {
      ctx.lead = { step: "name" };
      ctx.awaiting = null;
      ctx.offered = false;
      return bubbles(prefix ? [prefix, "What's your name?"] : ["What's your name?"], []);
    }

    function offerLead(text, quick) {
      ctx.offered = true;
      return { text: text, messages: [text], quick: quick || [] };
    }

    function defer(topicLabel) {
      return bubbles(["I don't have " + topicLabel + " written down, so I won't guess.", "Sean can cover it on the quote."], []);
    }

    function remember(raw, t) {
      var found = [
        [/\bf-?\s?450\b/i, "F-450"],
        [/\bf-?\s?350\b/i, "F-350"],
        [/\bf-?\s?250\b/i, "F-250"],
        [/\bf-?\s?150\b/i, "F-150"],
        [/\b2500\b/i, "2500"],
        [/\b1500\b/i, "1500"],
        [/\btacoma\b/i, "Tacoma"],
        [/\bcivic\b/i, "Civic"],
        [/\bsedan\b/i, "sedan"],
        [/\bsuv\b/i, "SUV"],
        [/\btesla\b/i, "Tesla"]
      ];
      for (var i = 0; i < found.length; i++) {
        if (found[i][0].test(raw) || found[i][0].test(t)) { ctx.vehicle = found[i][1]; break; }
      }
      var long = String(raw).match(/\b((?:19|20)\d{2})\s+([A-Za-z0-9][\w.'-]*(?:\s+[A-Za-z0-9][\w.'-]*){0,4})/);
      if (long) ctx.vehicle = (long[1] + " " + long[2]).replace(/[.!?]+$/, "").slice(0, 60);
      if (/\bfront doors?\b/.test(t)) ctx.job = "front doors";
      else if (asksWindshield(t)) ctx.job = (/\b(strip|eyebrow|visor)\b/.test(t) && !/\b(full|whole|entire)\b/.test(t)) ? "windshield strip" : "full windshield";
      else if (/\b(whole car|full vehicle|all (the )?windows)\b/.test(t)) ctx.job = "full vehicle";
      var y = extractYmm(raw);
      if (y) { ctx.ymm = y; ctx.vehicle = y; }
      var known = explicitExisting(t);
      if (known) ctx.existingTint = known;
    }

    function extractYmm(raw) {
      var m = String(raw || "").match(/\b((?:19|20)\d{2})\s+([A-Za-z][\w.'-]*(?:\s+[A-Za-z][\w.'-]*){0,4})/);
      if (!m) return null;
      var rest = m[2].replace(/\b(it|and|with|that|has|had|old|the|tint|tinted|windshield|please|but)\b.*$/i, "").replace(/[.!?,]+$/, "").trim();
      if (!rest || rest.length < 2) return null;
      return (m[1] + " " + rest).slice(0, 80);
    }
    function explicitExisting(t) {
      if (/\b(no tint|isn't tinted|isnt tinted|not tinted|never been tinted|no existing|bare glass|doesn't have tint|doesnt have tint)\b/.test(t)) return "no";
      if (/\b(old tint|already tinted|has tint|have tint|existing tint|currently tinted|it's tinted|its tinted|has old)\b/.test(t)) return "yes";
      return null;
    }
    function inPersonShade(t) {
      return /\b(not sure|unsure|don'?t know|look at shades|shades there|in person|when i (get there|arrive|come in))\b/.test(t);
    }
    function nextMissing() {
      if (!ctx.ymm) return { step: "ymm", text: "What's the year, make, and model?" };
      if (ctx.existingTint == null) return { step: "existing", text: "Any tint on it already?" };
      if (!ctx.shade) return { step: "shade", text: "How dark do you want it, or would you rather look at shades when you get here?" };
      ctx.ask = "done";
      return null;
    }
    function withNext(parts) {
      if (ctx.existingTint === "yes" && parts.join(" ").indexOf("come off first") < 0) parts.push("Old tint has to come off first. That'll be on the quote.");
      var n = nextMissing();
      if (n) { ctx.ask = n.step; parts.push(n.text); }
      return bubbles(parts, []);
    }
    function answerIntake(raw, t) {
      if (ctx.ask === "ymm") {
        var y = extractYmm(raw);
        if (!y) return bubbles(["I need the year, make, and model. Like a 2022 Toyota Tundra."], []);
        ctx.ymm = y;
        ctx.vehicle = y;
      } else if (ctx.ask === "existing") {
        if (/^(no|nope|nah|none)\b/.test(t.trim()) || explicitExisting(t) === "no") ctx.existingTint = "no";
        else ctx.existingTint = "yes";
      } else if (ctx.ask === "shade") {
        ctx.shade = inPersonShade(t) ? "Not sure, look at shades in person" : String(raw).replace(/\s+/g, " ").trim().slice(0, 80);
      }
      var parts = [];
      if (ctx.ask === "existing" && ctx.existingTint === "yes") parts.push("Old tint has to come off first. That'll be on the quote.");
      var n = nextMissing();
      if (n) { ctx.ask = n.step; parts.push(n.text); }
      else { ctx.ask = "done"; parts.push("Perfect. Use the free quote form and I'll follow up."); }
      return bubbles(parts, []);
    }
    function intakeSnapshot() {
      var bits = [];
      if (ctx.ymm || ctx.vehicle) bits.push("Vehicle: " + (ctx.ymm || ctx.vehicle));
      if (ctx.existingTint === "yes") bits.push("Existing tint: yes. Old tint comes off first, on the quote.");
      else if (ctx.existingTint === "no") bits.push("Existing tint: no.");
      if (ctx.shade) bits.push("Shade: " + ctx.shade);
      return { vehicle: ctx.ymm || ctx.vehicle || "", existingTint: ctx.existingTint || "", shade: ctx.shade || "", details: bits.join(" ") };
    }

    function windshieldReply(t) {
      if (/\b(boat|marine|yacht|vessel|pontoon|cabin cruiser)\b/.test(t)) {
        touch("windshield");
        ctx.svc = "mar";
        ctx.job = "boat windshield";
        return bubbles(["We do boat windshields.", "I don't have a boat price listed. " + WS_UNLISTED], []);
      }
      touch("windshield");
      ctx.svc = "auto";
      ctx.job = ctx.job || "full windshield";
      var copy = windshieldCopy(t + " " + norm(ctx.vehicle || ""), ctx.ymm || ctx.vehicle || "");
      return withNext(copy.split("\n\n"));
    }

    function leadResult(lead) {
      return {
        text: "Thanks, " + lead.name + ". We'll call **" + lead.phone + "** with a time to measure.",
        messages: ["Thanks, " + lead.name + ".", "We'll call **" + lead.phone + "** with a time to measure."],
        quick: [],
        lead: { name: lead.name, phone: lead.phone, interest: interest(), topics: topicNote() }
      };
    }

    function core(raw) {
      var t = norm(raw);
      var text = String(raw || "").trim();
      if (!text) return bubbles(["What are you looking to get tinted?"], []);

      // Update context from this message
      var s = svcOf(t);
      if (s) ctx.svc = s;

      // ----- Lead flow in progress -----
      if (ctx.lead) {
        var ph = extractPhone(text);
        var sc0 = scores(t);
        var top0 = sc0[0];
        if (top0 && top0.id === "no") { ctx.lead = null; return bubbles(["No worries.", "Call " + PHONE + " whenever you're ready."], []); }
        if (ctx.lead.step === "name") {
          if (ph) { ctx.lead.phone = ph; }
          var nm = extractName(text);
          var looksQuestion = /\?/.test(text) || /^(how|what|do|does|can|could|is|are|will|why|when|where|which)\b/i.test(text);
          if (nm && !looksQuestion) {
            ctx.lead.name = nm;
            if (ctx.lead.phone) { var L = ctx.lead; ctx.lead = null; ctx.leadsSaved++; return leadResult(L); }
            ctx.lead.step = "phone";
            return bubbles(["Nice to meet you, " + ctx.lead.name + ".", "What's the best number to reach you?"], []);
          }
          if (!looksQuestion) return bubbles(["Sorry, I missed that.", "What should we call you?"], []);
        } else if (ctx.lead.step === "phone") {
          if (ph) { ctx.lead.phone = ph; var L2 = ctx.lead; ctx.lead = null; ctx.leadsSaved++; return leadResult(L2); }
          if (!/\?/.test(text) && !(top0 && top0.s >= 4)) return bubbles(["I need a 10-digit phone number, like (239) 555-0123.", "What's the best number?"], []);
        }
      }

      remember(text, t);

      var sc = scores(t);
      var top = sc[0];
      var res = null;

      var sideQuestion = top && (top.id === "whoareyou" || (top.id === "law" && ctx.ask !== "shade" && /\b(legal|illegal|ticket)\b/.test(t)));
      if (ctx.ask && ctx.ask !== "done" && !asksWindshield(t) && !sideQuestion) {
        var taken = answerIntake(text, t);
        if (taken) return taken;
      }

      // Windshield questions get a price and the quote form. Florida tint rules stay out.
      if (asksWindshield(t)) return windshieldReply(t);

      // Awaiting vehicle details (auto price flow)
      if (ctx.awaiting === "vehicle" && !(top && top.s >= 5 && top.id !== "auto")) {
        var vm = text.match(/\b(19|20)\d{2}\b.*|\b(tesla|toyota|honda|ford|chevy|chevrolet|bmw|mercedes|audi|lexus|jeep|dodge|ram|nissan|hyundai|kia|subaru|mazda|volkswagen|vw|gmc|cadillac|acura|infiniti|volvo|porsche|land rover|range rover|rivian|lucid)\b.*/i);
        if (vm || (text.split(" ").length <= 6 && !/\?/.test(text) && !(top && top.s >= 4))) {
          ctx.vehicle = text.replace(/[.!]+$/, "").slice(0, 60);
          ctx.awaiting = "job";
          touch("vehicle: " + ctx.vehicle);
          return bubbles(["Got it, the " + ctx.vehicle + ".", "What are you looking to get tinted?"], []);
        }
        ctx.awaiting = null;
      }
      if (ctx.awaiting === "job" && /\b(windshield|strip|eyebrow|visor)\b/.test(t) && !(top && top.s >= 6 && top.id !== "removal")) {
        ctx.awaiting = null;
        return windshieldReply("windshield " + (ctx.vehicle || "") + " " + t);
      }
      if (ctx.awaiting === "job" && /\b(full|all (the )?windows|everything|whole|front|doors?|remov\w+|old tint|not sure|unsure|don'?t know|help me|recommend)\b/.test(t) && !(top && top.s >= 6 && top.id !== "removal")) {
        var job = /full|all|everything|whole/.test(t) ? "full vehicle" : /front|door/.test(t) ? "front doors" : /remov|old tint/.test(t) ? "old-tint removal" : "not sure yet";
        ctx.job = job; ctx.awaiting = null; touch("job: " + job);
        var named = ctx.vehicle ? " on the " + ctx.vehicle : "";
        var pre = job === "not sure yet" ? "No problem, we'll sort the windows when we see it." : job.charAt(0).toUpperCase() + job.slice(1) + named + ".";
        return bubbles([pre, "We price that up front by vehicle size, so I won't throw out a number. " + WS_UNLISTED], []);
      }

      // Short yes/no handling
      if (top && top.id === "yes" && (ctx.offered || ctx.awaiting)) {
        if (ctx.offered) return startLead();
      }
      if (top && top.id === "no" && ctx.offered) { ctx.offered = false; return bubbles(["No worries.", "What are you looking to get tinted?"], []); }
      if (top && top.id === "yes" && !ctx.offered) return bubbles(["Sure.", "What are you looking to get tinted?"], []);
      if (top && top.id === "no") return bubbles(["No worries.", "What are you looking to get tinted?"], []);

      // Explicit quote/callback words, also "get my quote" chips
      if (/\b(get my (exact )?quote|yes,? get my quote|get a quote|exact quote|free quote)\b/.test(t) || (top && top.id === "callback" && top.s >= 4 && !(top.id === "price"))) {
        // user wants a quote/callback/appointment
        var want = /\b(book|schedule|appointment|come out|come by|send someone|measure)\b/.test(t) ? "Great, let's get you on the list. The team replies with next steps and a time to measure." : "";
        if (ctx.svc === "auto" && !ctx.vehicle) { ctx.awaiting = "vehicle"; return bubbles([(want || "Sure, let's get you a quote."), "What are you driving (year, make, model)?"], []); }
        return startLead(want);
      }

      // Combined: area + process/timing
      var ids = sc.filter(function (x) { return x.s >= 3; }).map(function (x) { return x.id; });
      var primary = top ? top.id : null;
      var combo = null;
      if (ids.indexOf("area") >= 0 && (ids.indexOf("process") >= 0 || ids.indexOf("timing") >= 0) && !/\b(price|cost|how much)\b/.test(t)) combo = "area+process";
      if (ids.indexOf("area") >= 0 && /\bhow (does|do) (it|this|a job|you|things?)\b.*\bwork\b|\bhow it works\b|\bwhat to expect\b|\bhow does (the )?(process|job)\b/.test(t)) combo = "area+process";

      if (combo === "area+process") {
        touch("area"); touch("process");
        return offerLead(areaAnswer(t) + "\n\n" + KB.process + "\n\nThe fastest first step is a quote request: we reply with next steps and a time to measure.", ["Yes, get my quote"]);
      }

      // Single intent
      switch (primary) {
        case "greet": return bubbles(greetParts(), []);
        case "thanks": return { text: "You got it. Anything else?", quick: [] };
        case "bye": return { text: "Sounds good. Call " + PHONE + " anytime, or leave your name and number and we'll reach out.", quick: ["Get my exact quote"] };
        case "whoareyou":
          if (/\b(bot|robot|chatgpt|machine|real person|real human|human)\b/.test(t) || /\bai\b|\ba\.i\.?\b/.test(t) || /\btalking to\b/.test(t) || /\bare you real\b|\byou real\b/.test(t)) {
            return { text: "I'm PerformCore's virtual assistant. If you want Sean to follow up personally, use the free quote form and he'll take it from there.", quick: ["Get my free quote"] };
          }
          return { text: "I'm " + personaName() + ". I handle questions for the PerformCore team.", quick: [] };
        case "contact": touch("contact"); return offerLead(KB.contact.replace(" Or give me your name and number here and the team will reach out.", ""), ["Yes, get my quote"]);
        case "services": touch("services"); return { text: KB.about + "\n\nThree divisions: **Residential** (homes and new construction), **Commercial** (offices, gyms, plazas) and **Automotive** (cars, trucks and SUVs).", quick: ["How much to tint my car?", "Can you do my office or storefront?"] };
        case "price": return priceAnswer();
        case "law": touch("florida law"); ctx.svc = ctx.svc || "auto"; res = lawAnswer(t, text); return bubbles(ctx.vehicle ? [res + " That's for the " + ctx.vehicle + "."] : [res, "What are you driving?"], []);
        case "heat":
          touch("heat");
          if (ctx.svc === "auto" && SVC.auto.test(t) && !SVC.res.test(t)) return offerLead(KB.heat_auto + "\n\nJobs we do: full vehicle, front doors, windshield strips and old-tint removal.", ["Yes, get my quote"]);
          return offerLead(KB.heat, ["Yes, get my quote"]);
        case "glare": touch("glare"); return offerLead(KB.glare, ["Yes, get my quote"]);
        case "uv": touch("uv"); return offerLead(KB.uv, ["Yes, get my quote"]);
        case "privacy": touch("privacy"); return offerLead(KB.privacy, ["Yes, get my quote"]);
        case "security": touch("security film"); return offerLead(KB.security, ["Yes, get my quote"]);
        case "removal": touch("tint removal"); ctx.svc = "auto"; ctx.job = "old-tint removal"; ctx.awaiting = "vehicle"; return { text: KB.removal + "\n\nWhat are you driving (year, make, model)?", quick: [] };
        case "process": touch("process"); return offerLead(KB.process, ["Yes, get my quote"]);
        case "timing":
          touch("timing");
          if (/\b(how long|take all day|time frame|timeframe|turnaround|same day|same-day)\b/.test(t)) return offerLead("I don't have job-length times on hand, since it depends on the vehicle or how many windows. We measure first, then the quote and schedule are set. At the walkthrough we go over cure time and care.", ["Yes, get my quote"]);
          return offerLead("The first step is a quote request: we reply with next steps and a time to measure. I can't promise a date from here, but the team will set one with you.", ["Yes, get my quote"]);
        case "area": touch("area"); return offerLead(areaAnswer(t), ["Yes, get my quote"]);
        case "warranty":
          touch("guarantee question");
          return bubbles(["Yeah. We meet the industry standard of 95% contamination-free film. Small specks within that are normal.", "If you see bubbles, peeling, lifting edges, or contamination beyond that within 30 days, bring it back and we'll redo it free. That starts once the job is paid in full."], []);
        case "brands": touch("film brands question"); return defer("our film brand and type list");
        case "hours": touch("hours question"); return offerLead("I don't have our hours on hand. Call " + PHONE + " or leave your number and the team will get back to you.", ["Yes, get my quote"]);
        case "payment": touch("payment question"); return defer("payment and deposit details");
        case "builder": touch("builders"); return offerLead(KB.builder, ["Yes, get my quote"]);
        case "callback": return startLead();
      }

      // Service-only mentions
      if (s === "auto" || (ctx.svc === "auto" && SVC.auto.test(t))) {
        touch("automotive");
        if (ctx.job && ctx.job !== "full windshield") return priceAnswer();
        if (ctx.vehicle) return bubbles(["Got the " + ctx.vehicle + ".", "What are you looking to get tinted?"], []);
        return bubbles(["Yep, we do cars, trucks and SUVs.", "What are you looking to get tinted?"], []);
      }
      if (s === "res") { touch("residential"); return offerLead(KB.res, ["Will film really cool my house?", "Yes, get my quote"]); }
      if (s === "com") { touch("commercial"); return offerLead(KB.com, ["Yes, get my quote"]); }
      if (s === "mar") { touch("marine"); return offerLead(KB.mar, ["Yes, get my quote"]); }

      // Bare phone number outside a flow: treat as callback request
      if (extractPhone(text)) {
        var nm2 = extractName(text);
        if (nm2) { ctx.leadsSaved++; return leadResult({ name: nm2, phone: extractPhone(text) }); }
        ctx.lead = { step: "name", phone: extractPhone(text) };
        return { text: "Got your number. What's your name?", quick: [] };
      }

      // Fallback
      touch("other question");
      return bubbles(["Good question. I don't have that one, so I won't guess.", "Sean can answer it on the quote."], []);
    }

    function priceAnswer() {
      touch("pricing");
      if (ctx.svc === "auto") {
        if (ctx.ymm || ctx.vehicle) {
          var label = ctx.ymm || ctx.vehicle;
          var bit = ctx.job ? ctx.job + " on the " + label : "the " + label;
          return withNext([bit.charAt(0).toUpperCase() + bit.slice(1) + ". We price that up front by vehicle size, so I don't have a flat number.", WS_UNLISTED]);
        }
        ctx.ask = "ymm";
        return bubbles(["We price cars up front by vehicle size, so it depends what you drive.", "What's the year, make, and model?"], []);
      }
      if (ctx.svc === "res") {
        return offerLead("For homes and new construction, film is **priced per square foot by the film you pick**, after we measure on site. You see every window, film and square foot on a written quote before we start.\nI can't give a per-foot number without knowing the glass and film. " + WS_UNLISTED, ["Yes, get my quote"]);
      }
      if (ctx.svc === "com") {
        return offerLead("For buildings, you get a **written quote priced per square foot by film type**, with every window, film and square foot listed before we start.\nI can't give a number without knowing the glass and film. " + WS_UNLISTED, ["Yes, get my quote"]);
      }
      if (ctx.svc === "mar") { touch("marine"); return offerLead(KB.mar, ["Yes, get my quote"]); }
      ctx.awaiting = "svcpick";
      return bubbles(["Cars are priced up front by vehicle size. Homes and buildings are per square foot.", "What's it for, a car, a house, or a business?"], []);
    }

    function handle(raw) {
      var t = norm(raw);
      if (ctx.awaiting === "svcpick") {
        var s = svcOf(t) || (/\bmy car or truck\b/.test(t) ? "auto" : /\bmy home\b/.test(t) ? "res" : /\bmy business\b/.test(t) ? "com" : null);
        if (s) { ctx.svc = s; ctx.awaiting = null; return priceAnswer(); }
        ctx.awaiting = null;
      }
      return core(raw);
    }

    return {
      handle: function (x) {
        var r = handle(x);
        if (r) r.intake = intakeSnapshot();
        return r;
      },
      greeting: function () { return bubbles(greetParts(), []); },
      state: ctx
    };
  }

  var SUGGESTED_QUESTIONS = [
    "How much to tint my car?",
    "What tint is legal in Florida?",
    "Will film really cool my house?",
    "Can you do my office or storefront?",
    "Do you come to Cape Coral, and how does it work?"
  ];

  return { create: create, SUGGESTED_QUESTIONS: SUGGESTED_QUESTIONS, PHONE: PHONE, EMAIL: EMAIL, personaName: personaName, _norm: norm, _extractPhone: extractPhone, _extractName: extractName };
});

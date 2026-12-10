/* Chat transcript anonymizer (generated from site-chat/learn/src/scrub-core.js by build.sh; do not edit here). */
(function (root) {
  "use strict";
// Anonymizer for chat transcripts of visitors who never left contact info.
// ONE source: build.sh copies this body into public/chat-scrub.js (browser) and
// functions/chat-log/scrub.ts (edge function, authoritative). Plain ES5-ish JS so both can run it.
// Input: array of {t, w:"v"|"b", x, via}. Output: new array, same shape, with contact info and names removed.
var SCRUB_ASK = /what'?s your name\?|best number|your name and (?:best )?number|as(?:k)? for your name|como te llamas|mejor numero|tu nombre y tu mejor|nombre y (?:tu )?(?:mejor )?numero/i;
var SCRUB_ECHO = /^(?:nice to meet you|thanks,|thank you,|got your number|mucho gusto|gracias,|te llamaremos|we'?ll call|llamaremos)/i;
var SCRUB_LOOKS_LIKE_QUESTION = /\?|^\s*(?:how|what|when|where|why|who|do|does|can|could|is|are|will|would|cuanto|cuanta|cuantos|como|cuando|donde|que|quien|puedo|hacen|tienen|quiero|necesito|tengo|i want|i need|i have|do you)\b/;
var SCRUB_SAFE_REPLY = /^(?:no|nope|nah|yes|yeah|yep|ok|okay|sure|thanks|thank you|later|maybe|not now|no thanks|no thank you|gracias|no gracias|si|luego|despues|tal vez|ahorita no)\b[\s.!]*$/i;
function scrubFold(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
function scrubText(s, isBot) {
  s = String(s == null ? "" : s);
  s = s.replace(/[A-Za-z0-9._%+\-]+@[A-Za-z0-9\-]+(?:\.[A-Za-z0-9\-]+)+/g, "[email]");
  s = s.replace(/(?:\+?1[\s.\-]?)?\(?\d{3}\)?[\s.\-]?\d{3}[\s.\-]?\d{4}(?!\d)/g, "[phone]");
  s = s.replace(/\b\d{3}[\s.\-]\d{4}\b/g, "[phone]");
  s = s.replace(/\d{10,}/g, "[phone]");
  s = s.replace(/\b(?=[A-Za-z0-9]*\d)(?=[A-Za-z0-9]*[A-Za-z])[A-HJ-NPR-Za-hj-npr-z0-9]{17}\b/g, "[vin]");
  s = s.replace(/\b\d{1,5}\s+(?:[A-Za-z0-9.']+\s+){0,3}(?:st|street|ave|avenue|rd|road|blvd|boulevard|dr|drive|ln|lane|ct|court|way|pkwy|parkway|hwy|highway|cir|circle|pl|place|ter|terrace|trl|trail|calle|avenida)\b\.?/gi, "[address]");
  if (isBot) return s.slice(0, 700);
  s = s.replace(/\b(my name is|me llamo|mi nombre es|this is|my name's|name is|habla)\s+[\p{L}][\p{L}'\-]*(?:\s+[\p{L}][\p{L}'\-]*)?/giu, "$1 [name]");
  s = s.replace(/\b([Ii] am|[Ii]'m|[Ii]m|[Ss]oy|[Ii]t's|[Ii]ts)\s+([A-ZÁÉÍÓÚÑ][\p{L}'\-]+)(?:\s+([A-ZÁÉÍÓÚÑ][\p{L}'\-]+))?/gu, function (m, a, b, c) {
    return /^(?:Looking|Trying|Interested|Wanting|Not|Just|Also|Here|Ready|Sure|Okay|Ok|Thinking|Calling|Texting|In|From|On|At|The|A|An|Tint|Auto|Home|Business|Toyota|Honda|Ford|Chevy|Chevrolet|GMC|Dodge|Jeep|Nissan|Hyundai|Kia|Subaru|Mazda|BMW|Mercedes|Audi|Lexus|Acura|Tesla|Porsche|Cadillac|Lincoln|Buick|Volvo|Ram|Mini|Infiniti|Genesis|Volkswagen|VW)$/i.test(b) ? m : a + " [name]";
  });
  return s.slice(0, 700);
}
function scrubTurns(turns) {
  var out = [], afterAsk = false, i, t, x, f;
  turns = Array.isArray(turns) ? turns : [];
  for (i = 0; i < turns.length; i++) {
    t = turns[i] || {};
    x = String(t.x == null ? "" : t.x);
    f = scrubFold(x);
    if (t.w === "b") {
      if (SCRUB_ASK.test(f)) afterAsk = true;
      if (SCRUB_ECHO.test(f.trim())) x = "[lead confirmation]";
      else x = scrubText(x, true);
    } else {
      if (afterAsk && !SCRUB_SAFE_REPLY.test(f.trim()) && !SCRUB_LOOKS_LIKE_QUESTION.test(f) && f.trim().split(/\s+/).length < 5) x = "[reply]";
      else x = scrubText(x);
    }
    var o = { t: t.t, w: t.w === "b" ? "b" : "v", x: x, via: t.via };
    if (Array.isArray(t.q)) o.q = t.q.slice(0, 8).map(function (c) { return scrubText(String(c).slice(0, 40)); });
    out.push(o);
  }
  return out;
}
  var api = { scrubText: scrubText, scrubTurns: scrubTurns };
  if (typeof module === "object" && module.exports) module.exports = api; else root.PCScrub = api;
})(typeof self !== "undefined" ? self : this);

/* PerformCore instant square-foot estimate (homes and businesses). OFF until Sean sets the rates.
   When ENABLED is true, a chat message like "about 120 sq ft" in a home or business chat gets an estimated
   RANGE from the sqft-quote edge function. The per-square-foot rate, minimum and tiers live only in that
   function's secrets; this file never sees them and never shows $/sq ft. Nothing is sent while ENABLED is false. */
(function (root) {
  "use strict";
  var ENABLED = false; // flip to true only after the sqft-quote function is deployed and Sean approves the rates
  var URL = "https://jovhhdluaxydulcxrtqs.supabase.co/functions/v1/sqft-quote";
  var RX = /(\d{1,3}(?:,\d{3})*(?:\.\d+)?|\d+(?:\.\d+)?)\s*(?:sq\.?\s*f(?:ee)?t|sqft|sf|square\s*f(?:ee|oo)t|pies?\s*cuadrados?|p2)\b/i;
  function parse(text) {
    var m = RX.exec(String(text || ""));
    if (!m) return null;
    var n = Number(m[1].replace(/,/g, ""));
    return n >= 1 && n <= 20000 ? n : null;
  }
  function money(n) { return "$" + Math.round(Number(n)).toLocaleString("en-US"); }
  function request(sqft, type, lang) {
    if (!ENABLED) return Promise.reject(new Error("disabled"));
    return fetch(URL, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sqft: sqft, type: type, lang: lang, website: "" }) })
      .then(function (r) {
        return r.json().then(function (j) {
          if (r.status === 429 && j && j.error) return { blocked: j.error }; // friendly "call or text us" from the server
          if (!r.ok || !j.ok) throw new Error("failed");
          return j;
        });
      });
  }
  // Turn a server result into chat copy. Never includes a per-square-foot figure.
  function format(j, lang) {
    var es = lang === "es";
    if (j.blocked) return j.blocked;
    if (j.kind === "minimum") {
      return es
        ? "Los trabajos empiezan en " + money(j.startsAt) + ". El precio final se confirma cuando medimos."
        : "Jobs start at " + money(j.startsAt) + ". Final price confirmed when we measure.";
    }
    return es
      ? "Estimado " + money(j.low) + "–" + money(j.high) + ". El precio final se confirma cuando medimos."
      : "Estimated " + money(j.low) + "–" + money(j.high) + ". Final price confirmed when we measure.";
  }
  // div: "res" | "com" from the chat state. Returns a promise of a reply string, or null when it doesn't apply.
  function maybeQuote(text, div, lang) {
    if (!ENABLED || (div !== "res" && div !== "com")) return null;
    var sqft = parse(text);
    if (!sqft) return null;
    return request(sqft, div === "res" ? "residential" : "commercial", lang).then(function (j) { return format(j, lang); }, function () { return null; });
  }
  root.PCSqftQuote = { enabled: ENABLED, parse: parse, maybeQuote: maybeQuote, _format: format };
})(typeof self !== "undefined" ? self : this);

/* PerformCore instant square-foot quote (homes and businesses). OFF until Sean sets the rates.
   When ENABLED is true, a chat message like "about 120 sq ft" in a home or business chat gets an instant total
   from the sqft-quote edge function. The per-square-foot rate lives only in that function's secrets;
   this file never sees it. Nothing is sent while ENABLED is false. */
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
  function money(n) { return "$" + Math.round(n).toLocaleString("en-US"); }
  function request(sqft, type) {
    if (!ENABLED) return Promise.reject(new Error("disabled"));
    return fetch(URL, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sqft: sqft, type: type, website: "" }) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.ok) throw new Error(j.error || "failed"); return j.total; }); });
  }
  // div: "res" | "com" from the chat state. Returns a promise of a reply string, or null when it doesn't apply.
  function maybeQuote(text, div, lang) {
    if (!ENABLED || (div !== "res" && div !== "com")) return null;
    var sqft = parse(text);
    if (!sqft) return null;
    return request(sqft, div === "res" ? "residential" : "commercial").then(function (total) {
      return lang === "es"
        ? "Para unos " + sqft + " pies cuadrados, tu estimado es de " + money(total) + ". Sean lo confirma cuando mide, gratis."
        : "For about " + sqft + " sq ft, your estimate is " + money(total) + ". Sean confirms it when he measures, free.";
    }, function () { return null; });
  }
  root.PCSqftQuote = { enabled: ENABLED, parse: parse, maybeQuote: maybeQuote };
})(typeof self !== "undefined" ? self : this);

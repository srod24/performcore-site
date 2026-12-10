/* Shared quote payload for the website form and the chat helper.
   Both post to the same place the live performcoregroup.com form uses:
   the Supabase edge function that writes the quote_requests table.
   No secrets live here. The function URL is already public on the live site.
   Server-side delivery (and optional email) is configured with environment variables.
   Works in the browser (window.PCLead) and in Node (require). */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.PCLead = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var DEFAULT_ENDPOINT = "https://jovhhdluaxydulcxrtqs.supabase.co/functions/v1/submit-quote";
  var GOALS = ["Heat", "Glare", "Fading / UV protection", "Privacy", "Security / shatter protection", "Looks / style", "Not sure yet"];
  var SERVICES = { automotive: "Automotive", residential: "Residential", commercial: "Commercial", "not sure": "Not sure" };

  function clip(v, n) {
    return String(v == null ? "" : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, n);
  }

  function mapService(raw) {
    var original = String(raw || "").trim();
    var lower = original.toLowerCase();
    var head = lower.split("(")[0].replace(/quote request/g, "").trim();
    if (head === "marine" || head === "boat" || /^marine\b/.test(head)) return { service: "Not sure", label: "Marine" };
    if (head === "not sure / a mix" || head === "not sure/a mix") return { service: "Not sure", label: "Not sure / a mix" };
    if (head === "general" || head === "not specified" || head === "") return { service: "Not sure", label: "Not sure" };
    if (SERVICES[head]) return { service: SERVICES[head], label: SERVICES[head] };
    if (/\bmarine\b|\bboat\b/.test(lower)) return { service: "Not sure", label: "Marine" };
    if (/\bautomotive\b|\bcar\b|\btruck\b/.test(lower)) return { service: "Automotive", label: "Automotive" };
    if (/\bresidential\b|\bhome\b/.test(lower)) return { service: "Residential", label: "Residential" };
    if (/\bcommercial\b|\boffice\b|\bbusiness\b/.test(lower)) return { service: "Commercial", label: "Commercial" };
    return { service: "Not sure", label: original || "Not sure" };
  }

  function normalizeGoals(goals) {
    var list = Array.isArray(goals) ? goals : [];
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var s = String(list[i] || "").trim();
      if (GOALS.indexOf(s) >= 0 && out.indexOf(s) < 0) out.push(s);
    }
    return out.length ? out : ["Not sure yet"];
  }

  function isHoneypot(input) {
    return !!(input && String(input.website || "").trim());
  }

  function validateLead(input) {
    var name = String((input && input.name) || "").trim();
    if (!name || name.length > 100) return { ok: false, error: "Please add your name." };
    var phone = String((input && input.phone) || "").trim();
    var email = String((input && input.email) || "").trim();
    var digits = phone.replace(/\D/g, "");
    if (digits.length === 11 && digits.charAt(0) === "1") digits = digits.slice(1);
    var phoneOk = digits.length === 10;
    var emailOk = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(email);
    if (phone && !phoneOk) return { ok: false, error: "That phone number doesn't look right." };
    if (email && !emailOk) return { ok: false, error: "That email doesn't look right." };
    if (!phoneOk && !emailOk) return { ok: false, error: "Please add a phone number or an email." };
    return { ok: true };
  }

  /* Shape the live submit-quote function accepts.
     Marine is not one of its service values, so it is stored as Not sure and
     written into property and details, where the sales bot can still read it.
     "Not sure / a mix" is stored as Not sure for the same reason. */
  function buildUpstream(input) {
    input = input || {};
    var mapped = mapService(input.service);
    var paren = String(input.service || "").match(/\(([^)]+)\)/);
    var propertyBits = [];
    if (mapped.label !== mapped.service) propertyBits.push(mapped.label);
    if (paren && paren[1]) propertyBits.push(paren[1].trim());
    if (input.property) propertyBits.push(String(input.property).trim());
    var detailParts = [];
    if (mapped.label !== mapped.service) detailParts.push("Service selected: " + mapped.label + ".");
    if (input.details) detailParts.push(String(input.details).trim());
    if (input.topics) detailParts.push("Topics: " + String(input.topics).trim());
    if (input.transcript) detailParts.push("Transcript:\n" + String(input.transcript).trim());
    if (input.source) detailParts.push("Source: " + String(input.source).trim() + ".");
    var page = clip(input.page || "https://performcoregroup.com/", 300);
    return {
      service: mapped.service,
      goals: normalizeGoals(input.goals),
      name: clip(input.name, 100),
      phone: clip(input.phone, 40),
      email: clip(input.email, 120),
      property: clip(propertyBits.filter(Boolean).join(" — "), 300),
      details: clip(detailParts.filter(Boolean).join("\n\n"), 1800),
      website: "",
      page: page,
      chat: (input.chat && typeof input.chat === "object") ? input.chat : undefined
    };
  }

  function endpoint() {
    var cfg = (typeof window !== "undefined" && window.PC_LEAD) || {};
    return cfg.endpoint || DEFAULT_ENDPOINT;
  }

  function postJson(url, body) {
    var net = (typeof fetch === "function") ? fetch : null;
    if (!net) return Promise.reject(Object.assign(new Error("no fetch"), { fallback: true }));
    return net(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) {
        var ct = (r.headers && r.headers.get && r.headers.get("content-type")) || "";
        if (!/json/i.test(ct)) {
          var miss = new Error("no-api");
          miss.fallback = true;
          throw miss;
        }
        return r.json().then(function (j) {
          if (!r.ok || !j || !j.ok) {
            var err = new Error((j && j.error) || "Could not send");
            err.response = j;
            throw err;
          }
          return j;
        });
      })
      .catch(function (e) {
        if (e && e.fallback) throw e;
        if (e instanceof TypeError) {
          var miss2 = new Error("no-api");
          miss2.fallback = true;
          throw miss2;
        }
        throw e;
      });
  }

  /* Same-origin /api/quote when this site is served by the Node server.
     On static hosting (performcoregroup.com via GitHub Pages) that path 404s,
     and the browser calls the edge function directly. That function only
     allows the performcoregroup.com origin. */
  function submit(input) {
    if (isHoneypot(input)) return Promise.resolve({ ok: true });
    var v = validateLead(input);
    if (!v.ok) return Promise.reject(new Error(v.error));
    return postJson("api/quote", input).catch(function (e) {
      if (!e || !e.fallback) throw e;
      return postJson(endpoint(), buildUpstream(input));
    });
  }

  return {
    DEFAULT_ENDPOINT: DEFAULT_ENDPOINT,
    GOALS: GOALS,
    mapService: mapService,
    buildUpstream: buildUpstream,
    validateLead: validateLead,
    isHoneypot: isHoneypot,
    submit: submit
  };
});

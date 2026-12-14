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
      chat: (input.chat && typeof input.chat === "object") ? input.chat : undefined,
      attr: (input.attr && typeof input.attr === "object") ? input.attr : Track.leadAttr()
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


  /* Trackable chat links: /ask (English) and /pregunta (Spanish). Counts the click, remembers where the visitor
     came from for this visit, logs the first chat message, and tags a lead sent later in the same visit.
     The visitor is a random id kept in localStorage and sent only as its SHA-256 hash. No IP, no cookies.
     The key below is the project's public (publishable) key: it can only INSERT into link_clicks / link_events. */
  var Track = (function () {
    var SB = "https://jovhhdluaxydulcxrtqs.supabase.co/rest/v1/";
    var PUB = "sb_publishable_PJdtXXUxaOKe1WAaJWIjRQ_bcMTplS7";
    var VISIT_MS = 12 * 3600 * 1000;      // a visit's tag lasts 12 hours
    var OPEN_MS = 2 * 60 * 1000;          // the "open the chat" hand-off from /ask lasts 2 minutes
    function store() { try { return (typeof localStorage !== "undefined") ? localStorage : null; } catch (e) { return null; } }
    function get(k) { try { var s = store(); return s ? s.getItem(k) : null; } catch (e) { return null; } }
    function put(k, v) { try { var s = store(); if (s) s.setItem(k, v); } catch (e) {} }
    function del(k) { try { var s = store(); if (s) s.removeItem(k); } catch (e) {} }
    function cleanSrc(v) {
      var s = String(v == null ? "" : v).toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 24).replace(/-+$/g, "");
      return s || "direct";
    }
    function isTest() { return get("pc-test") === "1"; }
    function hex(buf) { var u = new Uint8Array(buf), o = ""; for (var i = 0; i < u.length; i++) o += (u[i] < 16 ? "0" : "") + u[i].toString(16); return o; }
    function randomHex(n) {
      var u = new Uint8Array(n);
      try { (self.crypto || self.msCrypto).getRandomValues(u); } catch (e) { for (var i = 0; i < n; i++) u[i] = Math.floor(Math.random() * 256); }
      return hex(u);
    }
    // Hash of the visitor's random id (never the id itself). Cached so it is computed once per browser.
    function visitorHash() {
      var cached = get("pc-vh");
      if (cached && /^[0-9a-f]{64}$/.test(cached)) return Promise.resolve(cached);
      var id = get("pc-vid");
      if (!id) { id = randomHex(16); put("pc-vid", id); }
      var done = function (h) { put("pc-vh", h); return h; };
      try {
        return self.crypto.subtle.digest("SHA-256", new TextEncoder().encode("pc|" + id)).then(function (b) { return done(hex(b)); }, function () { return done(randomHex(32)); });
      } catch (e) { return Promise.resolve(done(randomHex(32))); }
    }
    function readAttr() {
      try {
        var a = JSON.parse(get("pc-attr") || "null");
        if (!a || typeof a !== "object" || !(Date.now() - a.ts < VISIT_MS) || (a.link !== "/ask" && a.link !== "/pregunta") || !/^[0-9a-f]{64}$/.test(a.vh || "")) return null;
        return a;
      } catch (e) { return null; }
    }
    function writeAttr(a) { put("pc-attr", JSON.stringify(a)); }
    function post(table, row) {
      if (typeof fetch !== "function") return Promise.resolve(false);
      return fetch(SB + table, {
        method: "POST", keepalive: true, credentials: "omit",
        headers: { "content-type": "application/json", apikey: PUB, Authorization: "Bearer " + PUB, Prefer: "return=minimal" },
        body: JSON.stringify(row)
      }).then(function (r) { return r.ok; }, function () { return false; });
    }
    function param(name) {
      var m = new RegExp("[?&]" + name + "=([^&#]*)").exec((typeof location !== "undefined" && location.search) || "");
      try { return m ? decodeURIComponent(m[1].replace(/\+/g, " ")) : ""; } catch (e) { return m ? m[1] : ""; }
    }
    // Called by /ask and /pregunta. Resolves when the click is logged (or after 1 second), then the page redirects.
    function landing(link, lang) {
      if (param("test") === "1" || param("pctest") === "1") put("pc-test", "1");
      else if (param("test") === "0") del("pc-test");
      var src = cleanSrc(param("src"));
      put("pc-lang", lang === "es" ? "es" : "en");
      return visitorHash().then(function (vh) {
        var test = isTest();
        writeAttr({ link: link, src: src, vh: vh, ts: Date.now(), test: test, started: false });
        put("pc-open-chat", String(Date.now()));
        var ua = String((typeof navigator !== "undefined" && navigator.userAgent) || "").slice(0, 400);
        var sent = post("link_clicks", { path: link, src: src, user_agent: ua, visitor_hash: vh, is_test: test });
        var cap = new Promise(function (res) { setTimeout(res, 1000); });
        return Promise.race([sent, cap]);
      });
    }
    // The home page asks once whether it should open the chat because the visitor came from /ask or /pregunta.
    function consumeOpen() {
      var t = Number(get("pc-open-chat") || 0);
      del("pc-open-chat");
      return !!t && Date.now() - t < OPEN_MS;
    }
    // First visitor message of a tagged visit.
    function chatStarted() {
      var a = readAttr();
      if (!a || a.started) return false;
      a.started = true; writeAttr(a);
      post("link_events", { event_type: "chat_started", path: a.link, src: a.src, visitor_hash: a.vh, is_test: isTest() || a.test === true });
      return true;
    }
    // Attached to every lead sent during a tagged visit (see buildUpstream).
    function leadAttr() {
      var a = readAttr();
      return a ? { link: a.link, src: a.src, vh: a.vh, test: isTest() || a.test === true } : undefined;
    }
    return { cleanSrc: cleanSrc, isTest: isTest, visitorHash: visitorHash, landing: landing, consumeOpen: consumeOpen, chatStarted: chatStarted, leadAttr: leadAttr, readAttr: readAttr };
  })();

  return {
    DEFAULT_ENDPOINT: DEFAULT_ENDPOINT,
    Track: Track,
    GOALS: GOALS,
    mapService: mapService,
    buildUpstream: buildUpstream,
    validateLead: validateLead,
    isHoneypot: isHoneypot,
    submit: submit
  };
});

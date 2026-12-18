/* UI for the "Need a quick answer?" helper. Needs bot.js and lead.js first. */
(function () {
  "use strict";
  var log = document.getElementById("pc-log");
  var chipsEl = document.getElementById("pc-chips");
  var form = document.getElementById("pc-form");
  var input = document.getElementById("pc-input");
  var micBtn = document.getElementById("pc-mic");
  var spkBtn = document.getElementById("pc-spk");
  var card = document.getElementById("pc-card");
  var pill = document.getElementById("pc-pill");
  if (!log || !window.PCBot) return;

  var chatCfg = window.PC_CHAT || {};
  var person = String(chatCfg.name || "Sean").trim() || "Sean";
  // English or Spanish (lang.js). Falls back to English if lang.js is missing.
  var L = window.PCLang || { isEs: function () { return false; }, t: function (k, v) { var d = { chatName: "{name} from PerformCore", chatSub: "Text me a question. I'll keep it short.", chatLog: "Chat with {name} from PerformCore", sentNote: "Sent. The team will call you at the number you gave.", sendFailNote: "Couldn't send that just now. Please call", orEmail: "or email", voiceOn: "Voice replies on.", micAsk: "Ask by voice", micListening: "Listening, tap to stop", langNote: "", speechLang: "en-US" }; var s = d[k] || k; if (v) Object.keys(v).forEach(function (x) { s = s.split("{" + x + "}").join(v[x]); }); return s; }, onChange: function () {} };
  // Instant square-foot quote module (sqft-quote.js). It stays inert and makes no network calls while its ENABLED flag is false.
  if (!window.PCSqftQuote) { try { var sqs = document.createElement("script"); sqs.src = "sqft-quote.js"; sqs.async = true; document.head.appendChild(sqs); } catch (e) {} }
  function paintChatText() {
    var label = L.t("chatName", { name: person });
    var a = document.getElementById("pc-launch-name"); if (a) a.textContent = label;
    var b = document.getElementById("pc-title"); if (b) b.textContent = label;
    var subEl = document.getElementById("pc-sub"); if (subEl) subEl.textContent = L.t("chatSub");
    var logLabel = document.getElementById("pc-log"); if (logLabel) logLabel.setAttribute("aria-label", L.t("chatLog", { name: person }));
  }
  paintChatText();

  function newBot() { return (L.isEs() && window.PCBotES) ? PCBotES.create() : PCBot.create(); }
  var bot = newBot();
  var gen = 0;
  var asked = {};
  var transcript = [];
  // Full structured transcript for the "learn from chats" review: every turn with its time, who spoke,
  // the text, and how the visitor sent it (chip, typed or voice). Goes with the lead; see saveLead and anonLog.
  var turns = [];
  var sid = newSid();
  var startedAt = new Date().toISOString();
  var leadSent = false;
  var anonSent = 0;
  var anonTimer = null;
  var TEST_MODE = /[?&]pctest=1\b/.test(location.search) || !!(window.PCLead && PCLead.Track && PCLead.Track.isTest());
  function newSid() {
    var a = "abcdefghijklmnopqrstuvwxyz0123456789", out = "";
    try { var r = new Uint8Array(16); (window.crypto || window.msCrypto).getRandomValues(r); for (var i = 0; i < r.length; i++) out += a[r[i] % 36]; }
    catch (e) { for (var j = 0; j < 16; j++) out += a[Math.floor(Math.random() * 36)]; }
    return out;
  }
  function pushTurn(w, x, via, extra) {
    var t = { t: new Date().toISOString(), w: w, x: String(x == null ? "" : x).replace(/\*\*/g, "").slice(0, 700) };
    if (via) t.via = via;
    if (extra && extra.length) t.q = extra.slice(0, 8).map(function (c) { return String(c).slice(0, 40); });
    turns.push(t);
    scheduleAnon();
    return t;
  }
  function chatPayload() {
    var list = turns.slice();
    var body = { v: 1, sid: sid, lang: L.isEs() ? "es" : "en", started: startedAt, page: location.pathname.slice(0, 120), test: TEST_MODE, turns: list };
    while (JSON.stringify(body).length > 45000 && list.length > 14) list.splice(10, 2); // keep the start and the end
    return body;
  }
  function visitorCount() { var n = 0; for (var i = 0; i < turns.length; i++) if (turns[i].w === "v" && turns[i].x.charAt(0) !== "[") n++; return n; }
  function logEndpoint() {
    var cfg = window.PC_LEAD || {};
    if (cfg.chatEndpoint) return cfg.chatEndpoint;
    var d = (window.PCLead && window.PCLead.DEFAULT_ENDPOINT) || "";
    return d.replace(/submit-quote$/, "chat-log");
  }
  // Anonymous log of a session that has 3+ visitor messages and never left contact info. The anonymizer runs here
  // and again on the server, which stores no IP or user agent. Skipped for automated browsers unless ?pctest=1.
  function anonLog(final) {
    try {
      if (leadSent || !window.PCScrub || visitorCount() < 3 || turns.length === anonSent) return;
      if (navigator.webdriver && !TEST_MODE) return;
      var p = chatPayload();
      p.turns = window.PCScrub.scrubTurns(p.turns);
      anonSent = turns.length;
      fetch(logEndpoint(), { method: "POST", headers: { "content-type": "text/plain" }, body: JSON.stringify({ sid: p.sid, lang: p.lang, test: p.test, page: p.page, turns: p.turns }), keepalive: true, credentials: "omit" }).catch(function () {});
    } catch (e) {}
  }
  function scheduleAnon() {
    if (anonTimer) clearTimeout(anonTimer);
    anonTimer = setTimeout(function () { anonLog(false); }, 45000);
  }
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") anonLog(true); });
  window.addEventListener("pagehide", function () { anonLog(true); });
  var speakOn = false;
  var busy = false;

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function render(s) {
    return esc(s)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/https:\/\/buy\.stripe\.com\/[A-Za-z0-9]+/g, '<a href="$&" target="_blank" rel="noopener noreferrer">$&</a>')
      .replace(/\(239\) 296-9853/g, '<a href="tel:+12392969853">(239) 296-9853</a>')
      .replace(/hello@performcoregroup\.com/g, '<a href="mailto:hello@performcoregroup.com">hello@performcoregroup.com</a>')
      .replace(/free quote form/g, '<a href="#quote">free quote form</a>')
      .replace(/formulario de cotización gratis/g, '<a href="#quote">formulario de cotización gratis</a>')
      .replace(/Cooler inside, private by day, clear view out|Más fresco adentro, privacidad de día y la vista siempre clara|Reflective film, Naples-area home|Película reflectiva, casa en el área de Naples/g, '<a href="#home-reflective">$&</a>')
      .replace(/\n/g, "<br>");
  }
  function plain(s) { return String(s).replace(/\*\*/g, "").replace(/•/g, "").replace(/\n+/g, ". ").replace(/\s+/g, " ").replace(/\bVLT\b/g, "V L T").replace(/AS-1/g, "A S 1"); }
  function scrollLog() { log.scrollTop = log.scrollHeight; }

  function face(small) {
    var pic = document.createElement("picture");
    pic.className = "pc-face" + (small ? " pc-face-msg" : "");
    var source = document.createElement("source");
    source.type = "image/webp";
    source.srcset = "photos/sean-avatar-96.webp 1x, photos/sean-avatar-256.webp 2x";
    var img = document.createElement("img");
    img.className = "pc-ava";
    img.alt = "";
    img.width = small ? 32 : 46;
    img.height = small ? 32 : 46;
    img.src = "photos/sean-avatar-96.jpg";
    img.srcset = "photos/sean-avatar-96.jpg 1x, photos/sean-avatar-256.jpg 2x";
    pic.appendChild(source);
    pic.appendChild(img);
    return pic;
  }
  function addMsg(who, text, via, quick) {
    var d = document.createElement("div");
    d.className = "pc-msg " + (who === "user" ? "pc-user" : "pc-bot");
    if (who === "user") {
      d.textContent = text;
      log.appendChild(d);
    } else {
      d.innerHTML = render(text);
      var row = document.createElement("div");
      row.className = "pc-bubble-row";
      row.appendChild(face(true));
      row.appendChild(d);
      log.appendChild(row);
    }
    if (who !== "user" && d.offsetHeight > log.clientHeight - 24) {
      log.scrollTop += d.getBoundingClientRect().top - log.getBoundingClientRect().top - 8; // long answer: show its start
    } else scrollLog();
    transcript.push((who === "user" ? "Customer: " : "Helper: ") + text.replace(/\*\*/g, ""));
    pushTurn(who === "user" ? "v" : "b", text, who === "user" ? (via || "typed") : "", quick);
    return d;
  }
  function addNote(html) {
    var d = document.createElement("div"); d.className = "pc-note"; d.innerHTML = html; log.appendChild(d); scrollLog();
  }
  // "How to measure your windows" video button (Sean 5:32 PM Dec 9). The video file is only fetched after the tap.
  var MV_TEXT = {
    en: { button: "\u25b6 Watch how to measure your windows", close: "Close video", title: "How to measure your windows" },
    es: { button: "\u25b6 Mira c\u00f3mo medir tus ventanas", close: "Cerrar video", title: "C\u00f3mo medir tus ventanas" }
  };
  function addMeasureButton() {
    var tx = MV_TEXT[L.isEs() ? "es" : "en"];
    var wrap = document.createElement("div");
    wrap.className = "pc-vid-offer";
    var b = document.createElement("button");
    b.type = "button"; b.className = "pc-vid-btn"; b.textContent = tx.button;
    b.addEventListener("click", function () { pushTurn("v", "[tapped: " + tx.button.replace(/^\u25b6 /, "") + "]", "chip"); openMeasureVideo(b); });
    wrap.appendChild(b);
    log.appendChild(wrap); scrollLog();
    pushTurn("b", "[button shown: " + tx.button.replace(/^\u25b6 /, "") + "]");
  }
  function openMeasureVideo(btn) {
    var tx = MV_TEXT[L.isEs() ? "es" : "en"];
    var lang = L.isEs() ? "es" : "en";
    var box = document.createElement("div");
    box.className = "pc-vid";
    var close = document.createElement("button");
    close.type = "button"; close.className = "pc-vid-close"; close.setAttribute("aria-label", tx.close); close.textContent = "\u00d7";
    var v = document.createElement("video");
    v.setAttribute("controls", ""); v.setAttribute("playsinline", ""); v.setAttribute("preload", "none");
    v.muted = true; v.setAttribute("muted", "");
    v.poster = "media/measure-" + lang + "-9x16-poster.jpg";
    v.src = "media/measure-windows-" + lang + "-9x16.mp4";
    v.setAttribute("aria-label", tx.title);
    close.addEventListener("click", function () { try { v.pause(); } catch (e) {} v.removeAttribute("src"); try { v.load(); } catch (e) {} box.remove(); btn.focus({ preventScroll: true }); });
    box.appendChild(close); box.appendChild(v);
    btn.parentNode.insertBefore(box, btn.nextSibling);
    var p = v.play(); if (p && p.catch) p.catch(function () {});
    setTimeout(function () { try { box.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (e) {} }, 50);
  }
  function setChips(list, label) {
    chipsEl.innerHTML = "";
    if (!list || !list.length) return;
    if (label) { var l = document.createElement("div"); l.className = "pc-chips-label"; l.textContent = label; chipsEl.appendChild(l); }
    list.forEach(function (q) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "pc-chip" + (/quote|cotiz/i.test(q) ? " pc-primary" : ""); b.textContent = q;
      b.addEventListener("click", function () { send(q, "chip"); });
      chipsEl.appendChild(b);
    });
  }
  function speak(text) {
    if (!speakOn || !("speechSynthesis" in window)) return;
    try { window.speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(plain(text)); u.lang = L.t("speechLang"); u.rate = 1.02; window.speechSynthesis.speak(u); } catch (e) {}
  }

  function applyIntake(info) {
    if (!info) return;
    window.PC_INTAKE = info;
    var what = document.getElementById("q-what");
    if (what && info.vehicle) { what.value = info.vehicle; window.__pcChatFilledWhat = true; }
    var svc = document.getElementById("q-svc");
    if (svc && info.vehicle && !svc.value) svc.value = "Automotive";
    var ex = document.getElementById("q-existing");
    var sh = document.getElementById("q-shade");
    if (ex) ex.value = info.existingTint || "";
    if (sh) sh.value = info.shade || "";
  }
  function saveLead(lead) {
    var info = window.PC_INTAKE || {};
    var langNote = L.t("langNote");
    var body = {
      name: lead.name, phone: lead.phone, service: lead.interest, topics: lead.topics,
      property: info.vehicle || "", details: [info.details || "", langNote].filter(Boolean).join(" "),
      source: person + " chat", transcript: transcript.slice(-14).join("\n"),
      page: location.href.slice(0, 300),
      chat: chatPayload()
    };
    return window.PCLead.submit(body)
      .then(function () { leadSent = true; addNote(esc(L.t("sentNote"))); })
      .catch(function () { addNote(esc(L.t("sendFailNote")) + ' <a href="tel:+12392969853">(239) 296-9853</a> ' + esc(L.t("orEmail")) + ' <a href="mailto:hello@performcoregroup.com">hello@performcoregroup.com</a>.'); });
  }

  function send(text, via) {
    text = String(text || "").trim();
    if (!text || busy) return;
    busy = true;
    asked[text] = true;
    try { if (window.PCLead && PCLead.Track) PCLead.Track.chatStarted(); } catch (e) {}
    addMsg("user", text, via || "typed");
    input.value = "";
    setChips([]);
    var reply = bot.handle(text);
    applyIntake(reply.intake);
    showReplies(reply);
    // Instant square-foot quote for homes/businesses. Off (no network call) until sqft-quote.js sets ENABLED.
    var SQ = window.PCSqftQuote;
    var sq = SQ && SQ.enabled ? SQ.maybeQuote(text, bot.state && bot.state.svc, L.isEs() ? "es" : "en") : null;
    if (sq) sq.then(function (m) { if (m) addNote(esc(m)); });
  }

  function showReplies(r) {
    var parts = (r.messages && r.messages.length) ? r.messages.slice() : [r.text];
    var i = 0;
    var myGen = gen;
    function step() {
      var typing = document.createElement("div");
      typing.className = "pc-msg pc-bot";
      typing.innerHTML = '<span class="pc-typing" aria-hidden="true"><b></b><b></b><b></b></span>';
      var row = document.createElement("div");
      row.className = "pc-bubble-row";
      row.appendChild(face(true));
      row.appendChild(typing);
      log.appendChild(row); scrollLog();
      var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      var wait = reduce ? 20 : Math.min(850, 380 + Math.min(String(parts[i] || "").length, 90) * 4);
      setTimeout(function () {
        row.remove();
        if (myGen !== gen) return; // the language changed and the chat restarted
        addMsg("bot", parts[i], "", (i === parts.length - 1) ? (r.quick || []) : null);
        speak(parts[i]);
        i++;
        if (i < parts.length) step();
        else {
          setChips(r.quick || [], "");
          if (r.video === "measure") addMeasureButton();
          if (r.lead) saveLead(r.lead);
          busy = false;
        }
      }, wait);
    }
    if (!parts.length || !parts[0]) { busy = false; return; }
    step();
  }

  form.addEventListener("submit", function (e) { e.preventDefault(); send(input.value, "typed"); });

  // Voice (optional, Web Speech API)
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var rec = null;
  if (SR && micBtn) {
    micBtn.hidden = false;
    micBtn.addEventListener("click", function () {
      if (rec) { try { rec.stop(); } catch (e) {} return; }
      try {
        rec = new SR(); rec.lang = L.t("speechLang"); rec.interimResults = false; rec.maxAlternatives = 1;
        rec.onresult = function (ev) { var t = ev.results[0][0].transcript; send(t, "voice"); };
        rec.onend = function () { rec = null; micBtn.classList.remove("pc-listening"); micBtn.setAttribute("aria-label", L.t("micAsk")); };
        rec.onerror = function () { rec = null; micBtn.classList.remove("pc-listening"); };
        micBtn.classList.add("pc-listening"); micBtn.setAttribute("aria-label", L.t("micListening"));
        rec.start();
      } catch (e) { rec = null; micBtn.classList.remove("pc-listening"); }
    });
  }
  if ("speechSynthesis" in window && spkBtn) {
    spkBtn.hidden = false;
    spkBtn.addEventListener("click", function () {
      speakOn = !speakOn;
      spkBtn.classList.toggle("pc-on", speakOn);
      spkBtn.setAttribute("aria-pressed", speakOn ? "true" : "false");
      if (speakOn) { try { var u = new SpeechSynthesisUtterance(L.t("voiceOn")); u.lang = L.t("speechLang"); window.speechSynthesis.speak(u); } catch (e) {} }
      else { try { window.speechSynthesis.cancel(); } catch (e) {} }
    });
  }

  // Two short texts, ready when the panel opens. Not included in a later lead transcript.
  function greet() {
    var g = bot.greeting();
    (g.messages || [g.text]).forEach(function (p) { addMsg("bot", p); });
    setChips(g.quick || [], "");
    transcript.length = 0;
  }
  greet();

  // Switching language restarts the chat in the new language.
  L.onChange(function () {
    gen++; busy = false;
    anonLog(true);
    turns = []; sid = newSid(); startedAt = new Date().toISOString(); leadSent = false; anonSent = 0;
    log.innerHTML = ""; chipsEl.innerHTML = ""; asked = {};
    window.PC_INTAKE = null;
    var what = document.getElementById("q-what"), ex = document.getElementById("q-existing"), sh = document.getElementById("q-shade");
    if (ex) ex.value = ""; if (sh) sh.value = "";
    if (what && window.__pcChatFilledWhat) { what.value = ""; window.__pcChatFilledWhat = false; }
    bot = newBot();
    paintChatText();
    if (speakOn) { try { window.speechSynthesis.cancel(); } catch (e) {} }
    greet();
  });

  var launch = document.getElementById("pc-launch");
  var closeBtn = document.getElementById("pc-close");
  function setOpen(open) {
    if (!card) return;
    card.hidden = !open;
    if (launch) { launch.hidden = !!open; launch.setAttribute("aria-expanded", open ? "true" : "false"); }
    document.documentElement.classList.toggle("pc-chat-open", !!open);
    if (open) {
      // Bring the whole chat (messages and typing box) into view above the fold.
      setTimeout(function () { try { card.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) {} }, 30);
      setTimeout(function () { try { input.focus({ preventScroll: true }); } catch (e) {} }, 60);
    }
  }
  if (launch) launch.addEventListener("click", function () { setOpen(true); });
  // Arrived from the /ask or /pregunta link: open the chat and focus the typing box.
  try { if (window.PCLead && PCLead.Track && PCLead.Track.consumeOpen()) setOpen(true); } catch (e) {}
  if (closeBtn) closeBtn.addEventListener("click", function () { setOpen(false); });

  // Same launcher, parked at the corner once the chat scrolls away.
  if (pill && "IntersectionObserver" in window) {
    var seen = new Map();
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) { seen.set(e.target, e.isIntersecting); });
      var any = false; seen.forEach(function (v) { if (v) any = true; });
      pill.classList.toggle("pc-show", !any);
    }, { threshold: 0.05 });
    if (launch) io.observe(launch);
    if (card) io.observe(card);
    pill.addEventListener("click", function () {
      setOpen(true);
      card.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }
})();

/* Hide the sticky call bar while someone is typing, so it never sits on top of a field or the keyboard. */
(function () {
  var root = document.documentElement;
  function isField(el) { return el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName); }
  document.addEventListener("focusin", function (e) { if (isField(e.target)) root.classList.add("pc-typing"); });
  document.addEventListener("focusout", function () {
    setTimeout(function () { if (!isField(document.activeElement)) root.classList.remove("pc-typing"); }, 60);
  });
})();

/* The floating "Need a quick answer?" pill must not sit on top of the quote form's button. */
(function () {
  var form = document.getElementById("qform");
  if (!form || !("IntersectionObserver" in window)) return;
  new IntersectionObserver(function (en) {
    document.documentElement.classList.toggle("pc-in-form", en[0].isIntersecting);
  }, { threshold: 0.01 }).observe(form);
})();

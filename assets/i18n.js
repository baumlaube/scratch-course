/* Sprachhilfe (DaZ) für den Scratch-Kurs.
   Die Seiten sind deutsch geschrieben. Wählt jemand eine andere Sprache, ersetzt dieses Skript
   die Texte aus einem Wörterbuch: Schlüssel = deutscher Text (ohne HTML), Wert = Übersetzung (mit HTML).
   Scratch-Begriffe (Blocknamen, Menüs) bleiben in den Übersetzungen deutsch – die Schüler arbeiten mit deutschem Scratch.
   Fehlt eine Übersetzung, bleibt der deutsche Text stehen.
   Blocknamen in <em>…</em> bekommen automatisch den amtlichen Namen aus Scratch dahinter (bloecke.json, tools/i18n_bloecke.py),
   Blöcke zeigen ihn beim Zeigen mit der Maus und in der Blockliste oben auf der Seite.
   Lizenz: CC BY-SA 4.0 · herrseibert.de · Erstellt von der KI Claude von Anthropic. */
(function () {
  "use strict";
  const LANGS = {
    de: { name: "Deutsch", flag: "🇩🇪" },
    en: { name: "English", flag: "🇬🇧" },
    uk: { name: "Українська", flag: "🇺🇦" },
    ar: { name: "العربية", flag: "🇸🇾", dir: "rtl" },
    ru: { name: "Русский", flag: "🌐" },
    fr: { name: "Français", flag: "🇫🇷" },
    es: { name: "Español", flag: "🇪🇸" },
    tr: { name: "Türkçe", flag: "🇹🇷" },
    fa: { name: "فارسی / دری", flag: "🌐", dir: "rtl" },
    ro: { name: "Română", flag: "🇷🇴" },
    sq: { name: "Shqip", flag: "🇦🇱" },
    pl: { name: "Polski", flag: "🇵🇱" },
    vi: { name: "Tiếng Việt", flag: "🇻🇳" },
    bs: { name: "Bosanski", flag: "🇧🇦" },
  };
  const AVAILABLE = (document.currentScript && document.currentScript.dataset.langs || "de").split(",");
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* egal */ } },
  };
  const param = new URLSearchParams(location.search).get("lang");
  let lang = param || store.get("scratch-lang") || "de";
  if (!AVAILABLE.includes(lang)) lang = "de";
  if (param && AVAILABLE.includes(param)) store.set("scratch-lang", param);

  const base = (document.currentScript && document.currentScript.src || "").replace(/i18n\.js.*$/, "");
  const pageId = (document.currentScript && document.currentScript.dataset.page) || "index";

  const norm = (s) => String(s).replace(/<[a-zA-Z\/!][^>]*>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
  let dict = null, patterns = [];

  /* ---------- Arabisch, Persisch: Deutsches, Zahlen und Rechnungen im Satz bleiben von links nach rechts ----------
     Ohne diese Klammern (unsichtbare Zeichen U+2066 … U+2069) stünde dort „50-“ statt „-50“ und „!Hallo“ statt „Hallo!“. */
  const RTL = LANGS[lang].dir === "rtl";
  const DRIN = String.raw`(?:[\p{Script=Latin}\d\s.,:=<>\uE000-\uE002+\-−*×÷/%°()\[\]…!?'’"#_→≠≤≥²³]|\d\s?–(?=\s?\d)|·(?=\s?[-−(])|\d\s?·(?=\s?\d+\s?=))*[\p{Script=Latin}\d%°)\]!?…²³]`;
  const LAUF = new RegExp(String.raw`[-+−(\[#]*(?:\d+\s?–\s?(?=\d)|\d+\s?·\s?(?=\d+\s?=))*[\p{Script=Latin}\d](?:${DRIN}\.(?=[»”"])|\.(?=[»”"])|${DRIN})?`, "gu");
  const isoliert = (s) => `\u2066${s}\u2069`;
  function ltrLauf(m, pos, ganz) {
    let a = "", b = "";
    const zahl = (re) => (m.match(re) || []).length, ende = pos + m.length;
    if (/[!?]$/.test(m) && /[\u0600-\u06FF]/.test(ganz) && /^\s*($|[\u0600-\u06FF])/.test(ganz.slice(ende))) { b = m.slice(-1); m = m.slice(0, -1); }     // „!“ gehört zum arabischen Satz
    if (/^[a-z\d]\)$/i.test(m)) return isoliert(m) + b;                                    // „a)“, „1)“
    while (/\)$/.test(m) && zahl(/\)/g) > zahl(/\(/g)) { b = ")" + b; m = m.slice(0, -1); }
    while (/^\(/.test(m) && zahl(/\(/g) > zahl(/\)/g)) { a += "("; m = m.slice(1); }
    for (let i = m.length - 1, z = 0; i > 0; i--) {                                      // „0 (8 mindestens)“: an der offenen Klammer teilen
      if (m[i] === ")") z++; else if (m[i] === "(" && --z < 0) return a + ltrLauf(m.slice(0, i).trimEnd(), 0, "") + m.slice(m.slice(0, i).trimEnd().length, i + 1) + ltrLauf(m.slice(i + 1), 0, "") + b;
    }
    return /[^\p{L}\d]/u.test(m) ? a + isoliert(m) + b : a + m + b;
  }
  /** Richtungsklammern um alles Lateinische; HTML-Tags bleiben unberührt */
  function ltr(html) {
    if (!RTL || typeof html !== "string" || html.includes("\u2066")) return html;
    return html.split(/(<[^>]*>)/).map((s, i) => (i % 2 ? s : s.replace(/&lt;/g, "\uE000").replace(/&gt;/g, "\uE001").replace(/&amp;/g, "\uE002")
      .replace(LAUF, ltrLauf).replace(/[■□→←↑↓](?:\s?[■□→←↑↓]){2,}/g, isoliert).replace(/\uE000/g, "&lt;").replace(/\uE001/g, "&gt;").replace(/\uE002/g, "&amp;"))).join("");
  }
  /** Text ohne Übersetzung (deutsch oder nur Zahlen): als Ganzes von links nach rechts */
  const ltrRest = (html) => (RTL && typeof html === "string" && !/[<\u2066\u0600-\u06FF]/.test(html) && /[\p{L}\d]/u.test(html) && /[^\p{L}\d\s]/u.test(html) ? isoliert(html.trim()) : html);

  /** Übersetzt einen Text oder HTML-Schnipsel. Unbekanntes bleibt deutsch. */
  function T(html) {
    if (!dict || html === null || html === undefined) return html;
    const key = norm(html);
    if (!key) return html;
    if (Object.prototype.hasOwnProperty.call(dict, key)) return ltr(glossiere(dict[key]));
    for (const p of patterns) {
      const m = p.re.exec(key);
      if (!m) continue;
      const vals = m.slice(1).map((v) => (!p.roh && Object.prototype.hasOwnProperty.call(dict, v.trim()) ? dict[v.trim()] : v));   // eingesetzte Tipps mitübersetzen, Variablennamen (roh) nicht
      let i = 0;
      return ltr(glossiere(p.value.replace(/\{(\d*)\}/g, (_, n) => (n !== "" ? vals[+n] : vals[i++]) ?? "")));
    }
    return ltrRest(html);
  }

  /* ---------- Blocknamen: deutsch lassen, amtlichen Namen der Sprache dazuschreiben ---------- */
  let bloecke = [], werte = {}, eigene = {};       // eigene: „@werte“ der Seite, z. B. {"Tempo": "speed"} in Klasse 9
  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), escH = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  function blockSuche(text) {
    for (const b of bloecke) {
      const m = b.re.exec(text);
      if (m && !(b.de[0] === "{" && !/^[(<]/.test(text)) && !m.slice(1).some((v) => /^\s*[·,]/.test(v) || v.split("(").length !== v.split(")").length)
        && !(/^Zufallszahl von \{0\} bis/.test(b.de) && / [=<>] /.test(m[2]))) return { b, vals: m.slice(1) };
    }
    return null;
  }
  /** Ist der ganze Text eingeklammert? „(a) + (b)“ ist es nicht. */
  function klammer(t) {
    if (t.length < 3 || !["()", "<>"].includes(t[0] + t.slice(-1))) return false;
    let tiefe = 0;
    for (let i = 0; i < t.length; i++) {
      if (t[i] === t[0]) tiefe++; else if (t[i] === t.slice(-1)) tiefe--;
      if (!tiefe) return i === t.length - 1;
    }
    return false;
  }
  const slot = (v, roh) => { v = v.trim(); return roh ? v : /\) %$/.test(v) ? slot(v.slice(0, -2)) + " %" : eigene[v] || werte[v] || blockName(v) || v; };
  /** „setze Klicks auf 0“ → „set Klicks to 0“; null, wenn der Text kein Block ist (gleiche Regeln: namen_finder in tools/i18n_bloecke.py) */
  function blockName(text) {
    text = text.trim();
    if (eigene[text]) return eigene[text];
    if (klammer(text)) {
      const i = text.slice(1, -1).trim(), y = slot(i);
      return y === i ? null : text[0] + y + text.slice(-1);
    }
    const f = blockSuche(text);
    if (f) return f.b.x.replace(/\{(\d)\}/g, (_, n) => slot(f.vals[+n], f.b.roh[+n]));
    const m = /^(.+?) ([=<>+*/·-]) (.+)$/.exec(text);
    if (!m) return null;
    const y = `${slot(m[1])} ${m[2]} ${slot(m[3])}`;
    return y === text ? null : y;
  }
  function glossiere(html) {
    if (!bloecke.length || html.indexOf("<em>") < 0 || html.indexOf('class="bl-x"') >= 0) return html;
    const schon = new Set();                      // je Text jeden Block nur einmal erklären
    return html.replace(/<em>(.*?)<\/em>/g, (ganz, innen) => {
      const text = norm(innen), f = blockSuche(text), x = blockName(text), wer = f ? f.b.de : text;
      if (!x || schon.has(wer) || x === text) return ganz;
      schon.add(wer);
      return `${ganz} <span class="bl-x" lang="${lang}">(${escH(x)})</span>`;
    });
  }
  window.T = T;
  window.I18N = { lang, T, ready: false };

  /* ---------- Texte im Dokument ersetzen ---------- */
  const UNIT = new Set(["H1", "H2", "H3", "H4", "P", "LI", "TH", "TD", "BUTTON", "LABEL", "SMALL", "FIGCAPTION", "A", "OPTION", "SUMMARY", "DT", "DD", "CAPTION", "LEGEND"]);
  const SKIP = ".bs, .sb, .sb-stack, .buehne-blocks, .buehne-stage, script, style, svg, code.raw, .lang-menu, .wort, .nsd, .bl-liste";
  // Inseln: gezeichnete Blöcke, Eingabefelder, vom Skript gefüllte Stellen mitten im Satz. Im Schlüssel stehen sie als ‹1›, ‹2› …
  const INSEL = ".sb-inline, .sb-stack, input, select, textarea, [id]";
  const isUnit = (el) => (UNIT.has(el.tagName) || el.classList.contains("t") || el.matches(".chip, .badge, .rule, .calc, .day, .fb, .note, .merke-t, .quiz-q, .choice, .legende > *, .ok-attr, .ok-meth, .ok-kopf > span, .bk-t, .brand span"))
    && !el.querySelector(INSEL) && (/\p{L}{2}/u.test(el.textContent) || (RTL && !el.children.length && /\d/.test(el.textContent)));
  /** Satz mit Inseln übersetzen, ohne die Inseln anzufassen (Listener bleiben) */
  function inselSatz(el) {
    if (!(UNIT.has(el.tagName) || el.matches(".t, .fb, .note, .choice")) || !el.querySelector(INSEL)) return false;
    const inseln = [...el.querySelectorAll(INSEL)].filter((x) => !x.parentElement.closest(INSEL) || !el.contains(x.parentElement.closest(INSEL)) || x.parentElement.closest(INSEL) === el);
    const kopie = el.cloneNode(true), k = [...kopie.querySelectorAll(INSEL)].filter((x) => { const o = x.parentElement.closest(INSEL); return !o || o === kopie; });
    if (k.length !== inseln.length) return false;
    k.forEach((x, i) => x.replaceWith(`‹${i + 1}›`));
    const de = kopie.innerHTML, neu = T(de);
    if (neu === de) return false;
    el.innerHTML = neu.replace(/‹(\d+)›/g, '<x-insel data-n="$1"></x-insel>');
    el.querySelectorAll("x-insel").forEach((x) => { const o = inseln[+x.dataset.n - 1]; if (o) x.replaceWith(o); });
    el.setAttribute("data-tr", "");
    inseln.forEach(walk);
    return true;
  }

  function walk(el) {
    if (el.nodeType !== 1 || el.matches(SKIP)) return;
    if (isUnit(el)) {
      if (el.__tr === el.innerHTML) return;                     // schon übersetzt – sonst läuft der Beobachter im Kreis
      const t = T(el.innerHTML);
      if (t !== el.innerHTML) { const src = [...el.querySelectorAll("img")].map((i) => i.getAttribute("src")), ziel = [...el.querySelectorAll("a[href]")].map((x) => x.getAttribute("href"));
        el.innerHTML = t;
        const links = el.querySelectorAll("a[href]");      // gleicher Text auf mehreren Seiten („Weiter zu Teil 2 →“): Linkziel der Seite behalten
        if (ziel.length === 1 && links.length === 1 && !/creativecommons/.test(ziel[0])) links[0].setAttribute("href", ziel[0]);
        el.querySelectorAll("img").forEach((i, n) => src[n] && i.setAttribute("src", src[n]));      // Bildpfad der Seite behalten
        el.__tr = el.innerHTML; el.setAttribute("data-tr", ""); return; }
      const x = el.tagName === "TD" && !el.children.length && blockName(el.textContent);      // Block-Zeile in einer Werte-Tabelle
      if (x) { el.insertAdjacentHTML("beforeend", ` <span class="bl-x" lang="${lang}">(${ltr(escH(x))})</span>`); el.__tr = el.innerHTML; return; }
    }
    if (!el.hasAttribute("data-tr") && inselSatz(el)) return;
    for (const c of Array.from(el.children)) walk(c);
  }

  /** title, aria-label, alt … (reiner Text) */
  function attribute(root) {
    ["title", "aria-label", "alt", "placeholder"].forEach((a) => root.querySelectorAll(`[${a}]`).forEach((el) => {
      if (el.closest(".sb, .lang-menu")) return;
      const alt = el.getAttribute(a), neu = T(alt);
      if (neu !== alt) el.setAttribute(a, norm(neu));
    }));
  }

  /* ---------- Blöcke auf der Bühne: Name beim Zeigen und als Liste ---------- */
  /** Text eines gezeichneten Blocks; Felder werden zu „…“ (muster) oder zu ihrem Wert */
  function sbText(sb, muster) {
    let t = "";
    const geh = (n) => {
      if (n.nodeType === 3) { t += n.data; return; }
      if (n.nodeType !== 1 || n.matches(".sb-c-mid, .sb-count, .sb-c-else, i")) return;
      if (n.matches(".sb-flag")) { t += " ⚑ "; return; }
      if (n.matches(".sb-ico, .sb-proto, .sb-name")) { t += ` ${n.textContent} `; return; }
      if (n.matches(".sb, .sb-slot, .sb-in, .sb-dd, .sb-color, input, select")) {
        t += muster ? " … " : ` ${n.matches(".sb") ? sbText(n) : n.tagName === "SELECT" ? n.selectedOptions[0]?.textContent || "" : n.value ?? n.textContent.replace("▾", "")} `;
        return;
      }
      n.childNodes.forEach(geh); t += " ";
    };
    sb.childNodes.forEach(geh);
    return t.replace(/\s+/g, " ").trim();
  }
  const zeigBlock = (sb) => {
    const x = blockName(sbText(sb));
    if (x) sb.title = ltr(x); else sb.removeAttribute("title");
  };
  document.addEventListener("mouseover", (ev) => { const sb = lang !== "de" && ev.target.closest && ev.target.closest(".sb"); if (sb) zeigBlock(sb);
    const st = !sb && lang !== "de" && ev.target.closest && ev.target.closest(".nsd *"), x = st && !st.children.length && blockName(st.textContent);
    if (x) st.title = ltr(x); });

  function blockListe() {
    const da = new Map();
    document.querySelectorAll("main .sb:not(.bl-b)").forEach((sb) => {
      const de = sbText(sb, true), x = blockName(de), farbe = [...sb.classList].find((c) => /^sb-(events|motion|looks|control|pen|sensing|operators|data|sound|music|myblocks)$/.test(c));
      if (x && !da.has(de)) da.set(de, { x, farbe });
    });
    document.querySelectorAll("main .nsd *").forEach((e) => {          // Struktogramm-Texte, soweit sie wie Blöcke heißen
      const de = e.children.length ? "" : e.textContent.trim(), x = de && !/\d/.test(de) && blockName(de);
      if (x && !da.has(de)) da.set(de, { x, farbe: "" });
    });
    const ordnung = ["events", "motion", "looks", "sound", "music", "control", "sensing", "operators", "data", "pen"];
    const rang = (f) => { const i = ordnung.indexOf(String(f).slice(3)); return i < 0 ? 99 : i; };
    return [...da].sort((a, b) => rang(a[1].farbe) - rang(b[1].farbe));
  }
  function listeEinbauen(vor) {
    if (!bloecke.length || !document.querySelector("main .sb") || document.querySelector(".jg-label")) return;     // Startseite: keine Liste
    const d = document.createElement("details");
    d.className = "card bl-liste";
    d.innerHTML = `<summary>🧩 ${T("Die Blöcke dieser Seite in deiner Sprache")}</summary><div class="tbl-scroll"><table class="plain"></table></div>`;
    d.addEventListener("toggle", () => {
      if (d.open) d.querySelector("table").innerHTML = blockListe().map(([de, b]) =>
        `<tr><td lang="de"><span class="${b.farbe ? "sb " + b.farbe + " " : ""}bl-b">${escH(de)}</span></td><td>${ltr(escH(b.x))}</td></tr>`).join("");
    });
    vor.after(d);
  }

  /* ---------- Sprachwahl im Kopf ---------- */
  function menu() {
    const bar = document.querySelector(".top .wrap");
    if (!bar || AVAILABLE.length < 2) return;
    const wrap = document.createElement("div");
    wrap.className = "lang-menu";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lang-btn";
    btn.setAttribute("aria-haspopup", "true");
    btn.setAttribute("aria-label", "Sprache / Language");
    btn.textContent = `🌐 ${LANGS[lang].name}`;
    const list = document.createElement("ul");
    list.hidden = true;
    AVAILABLE.forEach((l) => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      const u = new URL(location.href);
      u.searchParams.set("lang", l);
      a.href = u.pathname + u.search + u.hash;
      a.textContent = `${LANGS[l].flag} ${LANGS[l].name}`;
      a.lang = l;
      if (l === lang) a.setAttribute("aria-current", "true");
      a.addEventListener("click", () => store.set("scratch-lang", l));
      li.appendChild(a);
      list.appendChild(li);
    });
    btn.addEventListener("click", () => { list.hidden = !list.hidden; });
    document.addEventListener("click", (ev) => { if (!wrap.contains(ev.target)) list.hidden = true; });
    wrap.append(btn, list);
    bar.insertBefore(wrap, bar.querySelector(".theme-btn"));
    if (lang !== "de") {
      const note = document.createElement("div");
      note.className = "lang-note";
      note.innerHTML = T("Sprachhilfe: Die Scratch-Blöcke bleiben deutsch, so wie in Scratch an der Schule.");
      document.querySelector("main")?.prepend(note);
      if (note.isConnected) listeEinbauen(document.querySelector("details.woerter") || note);
    }
  }

  const domReady = new Promise((r) => (document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", r) : r()));
  // Seitenskripte (DOMContentLoaded) erst starten, wenn das Wörterbuch da ist –
  // sonst bleiben Rückmeldungen, die gleich beim Laden erscheinen, deutsch.
  const waiting = [];
  if (lang !== "de") {
    const orig = document.addEventListener.bind(document);
    document.addEventListener = function (type, fn, opts) {
      if (type === "DOMContentLoaded" && !window.I18N.ready) { waiting.push(fn); return; }
      return orig(type, fn, opts);
    };
  }
  async function load(name) {
    try {
      const res = await fetch(`${base}i18n/${lang}/${name}.json`, { cache: "no-cache" });
      return res.ok ? await res.json() : {};
    } catch (e) { return {}; }
  }

  if (lang !== "de") {
    document.documentElement.lang = lang;
    if (LANGS[lang].dir) document.documentElement.dir = LANGS[lang].dir;
    Promise.all([load("common"), load(pageId), load("bloecke"), load("woerter"), domReady]).then(([common, page, bl, wo]) => {
      werte = bl.w || {};
      eigene = page["@werte"] || {};
      delete page["@werte"];
      // Heißt eine Variable der Seite wie ein Wort aus einem Block („Tempo“ in der Musik), gilt der Variablen-Block
      bloecke = (bl.m || []).filter(([de]) => !Object.keys(eigene).some((k) => de.includes(k))).map(([de, x]) => ({ de, x, roh: (de.match(/\{\d!?\}/g) || []).map((s) => s.includes("!")), re: new RegExp("^" + de.split(/\{\d!?\}/).map(escRe).join("(.+?)") + "$") }));
      dict = Object.assign({}, common, page);
      patterns = Object.keys(dict).filter((k) => k.includes("{")).map((k) => ({
        re: new RegExp("^" + k.split(/\{\d*\}/).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("(.*?)") + "$"),
        value: dict[k],
        roh: /^(setze|ändere) \{/.test(k),
        fest: k.replace(/\{\d*\}/g, "").length,
      })).sort((a, b) => b.fest - a.fest);   // genaueste Muster zuerst
      waiting.splice(0).forEach((fn) => { try { fn(new Event("DOMContentLoaded")); } catch (e) { console.error(e); } });
      setTimeout(() => {           // nach den Seitenskripten, damit auch Quiz & Co. schon da sind
        document.title = norm(T(document.title));
        walk(document.body);
        attribute(document.body);
        document.querySelectorAll(".wort").forEach((el) => {     // Wörter-Kasten: deutsches Wort bleibt, Übersetzung darunter
          const w = wo[norm((el.firstChild && el.firstChild.data) || "")];
          if (w) el.insertAdjacentHTML("beforeend", `<span class="bl-x wort-x" lang="${lang}">${ltr(escH(w))}</span>`);
        });
        // Was Seitenskripte später einsetzen (Rückmeldungen, Tabellen), übersetzt der Beobachter
        new MutationObserver((liste) => {
          const dran = new Set();
          liste.forEach((m) => { if (m.addedNodes.length && m.target.isConnected && !m.target.closest(SKIP)) dran.add(m.target); });
          dran.forEach((el) => {
            let u = el;
            for (let p = el; p && p !== document.body; p = p.parentElement) if (isUnit(p)) u = p;
            walk(u);
          });
        }).observe(document.body, { childList: true, subtree: true });
        menu();
        window.I18N.ready = true;
        document.dispatchEvent(new Event("i18n-ready"));
      }, 0);
    });
  } else {
    domReady.then(() => setTimeout(menu, 0));
  }
})();

/* Scratch-Kurs · gemeinsame Bausteine: Hell/Dunkel, Quiz, Vorhersage, Hilfe-Leiter, Ich-kann-Liste.
   Grundlage: Calc-Kurs. Lizenz: CC BY-SA 4.0 · herrseibert.de · Erstellt von der KI Claude von Anthropic. */
(function () {
  "use strict";
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* privater Modus: egal */ } },
  };

  const T = (x) => (window.T ? window.T(x) : x);   // Sprachhilfe (i18n.js), falls geladen

  /* Hell / Dunkel */
  const saved = store.get("scratch-theme");
  if (saved) document.documentElement.dataset.theme = saved;
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest(".theme-btn");
    if (!b) return;
    const dark = document.documentElement.dataset.theme
      ? document.documentElement.dataset.theme === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    store.set("scratch-theme", next);
  });

  /** Rückmeldung in einem .fb-Element anzeigen. kind: ok | hint | info */
  function feedback(el, html, kind) {
    el.className = "fb show " + kind;
    el.innerHTML = T(html);
  }

  /**
   * Eine Auswahlfrage (z. B. Vorhersage „Überleg:“). Antworten in el.querySelectorAll(".choice").
   * opts: { right: index, why, miss: [Satz je falscher Antwort], fb: Element, onDone(ok) }
   */
  function pick(box, opts) {
    const buttons = [...box.querySelectorAll(".choice")];
    buttons.forEach((b, i) => b.addEventListener("click", () => {
      buttons.forEach((x, xi) => { x.disabled = true; if (xi === opts.right) x.classList.add("right"); });
      const ok = i === opts.right;
      if (!ok) b.classList.add("wrong");
      const miss = !ok && opts.miss && opts.miss[i] ? T(opts.miss[i]) + " " : "";
      if (opts.fb) feedback(opts.fb, T(ok ? "✔ Richtig!" : "✘ Nicht ganz.") + " " + miss + T(opts.why || ""), ok ? "ok" : "hint");
      if (opts.onDone) opts.onDone(ok);
    }));
  }

  /** Zufällige Reihenfolge 0 … n-1 – damit die richtige Antwort nicht immer an derselben Stelle steht */
  function mischen(n) {
    const a = [...Array(n).keys()];
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  /* Zwischenstand, solange der Tab offen ist (sessionStorage): übersteht F5, am nächsten Tag ist alles frisch.
     Ein Schlüssel je Seite und Aufgabe (wie im Calc-Kurs). */
  const PRE = () => "sitzung:" + location.pathname + ":";
  function sitzung(name) {
    const k = PRE() + name;
    return {
      get() { try { return JSON.parse(sessionStorage.getItem(k) || "null"); } catch (e) { return null; } },
      set(v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* egal */ } },
    };
  }

  /* Eine Frage aufbauen: Nummer, Frage, ggf. Skript-Bild, gemischte Antworten, Rückmeldung, Knopfzeile. */
  function frageBauen(el, item, ord, nrText) {
    el.innerHTML = "";
    if (nrText) {
      const nr = document.createElement("p");
      nr.className = "wdh-step";
      nr.textContent = nrText;
      el.appendChild(nr);
    }
    const q = document.createElement("p");
    q.className = "quiz-q";
    q.innerHTML = `<span class="t">${T(item.q)}</span>`;
    el.appendChild(q);
    if (item.html) {                     // z. B. ein Skript als Bild der Blöcke
      const extra = document.createElement("div");
      extra.className = "quiz-extra";
      extra.innerHTML = item.html;
      el.appendChild(extra);
    }
    const box = document.createElement("div");
    box.className = "choices";
    const btns = ord.map((oi) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "choice";
      b.dataset.i = oi;                  // Nummer in der Liste der Seite
      b.innerHTML = T(item.options[oi]);
      box.appendChild(b);
      return b;
    });
    const why = document.createElement("p");
    why.className = "fb quiz-why";
    why.setAttribute("aria-live", "polite");
    const row = document.createElement("div");
    row.className = "btn-row quiz-nav";
    el.append(box, why, row);
    return { btns, why, row };
  }
  const knopf = (text, cls) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = cls || "btn";
    b.textContent = T(text);
    return b;
  };

  /**
   * Quiz (z. B. „Weißt du noch?“): questions = [{ q, html?, options:[...], right: index, why, miss:[...] }]
   * Eine Frage nach der anderen („Aufgabe 2 von 3“, 16.12.2026 wie im Calc-Kurs): „Weiter →“ erst nach der Antwort,
   * „← Zurück“ zeigt die vorige Frage beantwortet. Nach der letzten Frage: Ergebnis, Klasse .quiz-fertig
   * (und .alle-richtig, wenn alles stimmt – für data-richtig, sonst „Noch einmal“).
   * miss (optional): pro Antwort ein Satz zum typischen Denkfehler dahinter (null bei der richtigen).
   */
  function quiz(el, questions) {
    const n = questions.length;
    const mem = sitzung("quiz:" + (el.id || "quiz"));
    const neu = () => ({ i: 0, ord: questions.map((it) => mischen(it.options.length)), antw: [] });
    let st = mem.get();
    if (!st || !Array.isArray(st.ord) || st.ord.length !== n || st.ord.some((o, k) => o.length !== questions[k].options.length)) st = neu();
    el.classList.add("quiz");
    const beantwortet = () => questions.every((_, k) => st.antw[k] != null);
    const richtig = () => questions.filter((it, k) => st.antw[k] != null && st.ord[k][st.antw[k]] === it.right).length;

    function zeige(scroll) {
      const k = st.i, item = questions[k], ord = st.ord[k];
      const { btns, why, row } = frageBauen(el, item, ord, n > 1 ? T(`Aufgabe ${k + 1} von ${n}`) : "");
      const zurueck = knopf("← Zurück", "btn secondary");
      zurueck.hidden = k === 0;
      zurueck.addEventListener("click", () => { st.i--; mem.set(st); zeige(true); });
      const weiter = knopf("Weiter →");
      weiter.hidden = true;
      weiter.addEventListener("click", () => { st.i++; mem.set(st); zeige(true); });
      row.append(zurueck, weiter);
      const score = document.createElement("p");
      score.className = "quiz-score";
      score.setAttribute("aria-live", "polite");
      el.appendChild(score);

      function antwort(pos) {
        const r = ord.indexOf(item.right);
        btns.forEach((b, j) => { b.disabled = true; if (j === r) b.classList.add("right"); });
        const ok = pos === r;
        if (!ok) btns[pos].classList.add("wrong");
        const miss = !ok && item.miss && item.miss[ord[pos]] ? T(item.miss[ord[pos]]) + " " : "";
        feedback(why, T(ok ? "✔ Richtig!" : "✘ Nicht ganz.") + " " + miss + T(item.why || ""), ok ? "ok" : "hint");
        why.classList.add("quiz-why");
        if (k < n - 1) { weiter.hidden = false; return; }
        if (!beantwortet()) return;
        const c = richtig();
        el.classList.add("quiz-fertig");
        score.innerHTML = T(c === n ? `🏆 ${c} von ${n} – stark!` : `${c} von ${n} richtig. Lies dir die Erklärungen noch einmal durch.`);
        if (c === n) { el.classList.add("alle-richtig"); return; }
        const again = knopf("↺ Noch einmal", "btn secondary quiz-again");   // bis alles sitzt (data-richtig wartet darauf)
        again.addEventListener("click", () => { st = neu(); mem.set(st); el.classList.remove("quiz-fertig"); zeige(true); });
        score.after(again);
      }
      btns.forEach((b, pos) => b.addEventListener("click", () => {
        if (st.antw[k] != null) return;
        st.antw[k] = pos; mem.set(st);
        antwort(pos);
      }));
      if (st.antw[k] != null) antwort(st.antw[k]);
      if (scroll && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" });
    }
    zeige(false);
  }

  /**
   * Kurz-Check in Runden (16.12.2026, Idee der Lehrkraft im Calc-Kurs: Schüler klickten wahllos, bis alles grün war).
   * Aus dem Pool (≥ 8 Fragen, Format wie quiz) werden `ziehen` (4) Fragen gezogen, eine nach der anderen.
   * Nur die erste Antwort zählt. Falsch → nur der miss-Satz zur gewählten Antwort, die richtige wird NICHT verraten.
   * Ab `mindestens` (75 %) richtig: geschafft (.alle-richtig, .quiz-fertig, onDone). Sonst neue Runde mit anderen Fragen.
   * Zustand in sessionStorage: F5 würfelt nicht neu (sonst könnte man durch Neuladen schummeln).
   */
  function kurzCheck(el, pool, opts = {}) {
    const n = Math.min(opts.ziehen || 4, pool.length);
    const need = Math.min(opts.mindestens || Math.ceil(n * 0.75), n);
    const mem = sitzung("check:" + (el.id || "quiz"));
    let st = mem.get();
    let vorher = null;
    // Prüfung für den Seitentest (tools/test_seiten.py): Pool groß genug, miss passt zu den Antworten
    pool.forEach((it, k) => {
      const f = [];
      if (!(it.right >= 0 && it.right < it.options.length)) f.push("right außerhalb");
      const kurz = it.miss && it.miss.length === it.options.length - 1 && it.right === it.options.length - 1;   // letzte richtig: null darf fehlen
      if (!it.miss || (it.miss.length !== it.options.length && !kurz)) f.push("miss passt nicht zu options");
      else if (!kurz && it.miss[it.right] !== null) f.push("miss[right] ist nicht null");
      else if (it.miss.some((m, o) => o !== it.right && !m)) f.push("miss fehlt");
      if (f.length && window.__fehler) window.__fehler.push(`Kurz-Check Frage ${k + 1}: ${f.join(", ")}`);
    });
    if (pool.length < 8 && window.__fehler) window.__fehler.push(`Kurz-Check: nur ${pool.length} Fragen im Pool (mind. 8)`);
    el.classList.add("quiz", "kurz-check");
    el.kurzCheck = { pool, stand: () => st };   // für den Registertest

    function neueRunde(scroll) {
      let ids;
      do { ids = mischen(pool.length).slice(0, n); }   // nicht genau dieselben Fragen wie eben
      while (vorher && pool.length > n && ids.slice().sort().join() === vorher);
      vorher = ids.slice().sort().join();
      st = { runde: ids.map((k) => [k, mischen(pool[k].options.length)]), i: 0, antw: [], fertig: false };
      mem.set(st);
      el.classList.remove("quiz-fertig", "alle-richtig");
      zeige(scroll);
    }
    const richtig = () => st.antw.filter((a, k) => a != null && st.runde[k][1][a] === pool[st.runde[k][0]].right).length;

    function zeige(scroll) {
      if (st.i >= n) ergebnis();
      else {
        const [k, ord] = st.runde[st.i];
        const item = pool[k];
        const { btns, why, row } = frageBauen(el, item, ord, T(`Frage ${st.i + 1} von ${n}`));
        const weiter = knopf(st.i + 1 < n ? "Weiter →" : "Auswerten");
        weiter.hidden = true;
        weiter.addEventListener("click", () => { st.i++; mem.set(st); zeige(true); });
        row.appendChild(weiter);
        const antwort = (pos) => {
          const o = ord[pos];
          btns.forEach((b) => { b.disabled = true; });
          if (o === item.right) {
            btns[pos].classList.add("right");
            feedback(why, T("✔ Richtig!") + " " + T(item.why || ""), "ok");
          } else {
            btns[pos].classList.add("wrong");
            const miss = item.miss && item.miss[o] ? T(item.miss[o]) : T("Das passt nicht. Schau dir das Thema in den Reitern davor noch einmal an.");
            feedback(why, T("✘ Nicht ganz.") + " " + miss, "hint");
          }
          why.classList.add("quiz-why");
          weiter.hidden = false;
        };
        btns.forEach((b, pos) => b.addEventListener("click", () => {
          if (st.antw[st.i] != null) return;
          st.antw[st.i] = pos; mem.set(st);
          antwort(pos);
        }));
        if (st.antw[st.i] != null) antwort(st.antw[st.i]);
      }
      if (scroll && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" });
    }

    function ergebnis() {
      el.innerHTML = "";
      const r = richtig();
      const p = document.createElement("p");
      p.className = "quiz-score";
      p.setAttribute("aria-live", "polite");
      el.appendChild(p);
      if (r >= need) {
        p.innerHTML = r === n ? T(`🏆 ${n} von ${n} – stark!`) : T(`✔ ${r} von ${n} richtig – geschafft!`);
        if (!st.fertig) { st.fertig = true; mem.set(st); }
        el.classList.add("quiz-fertig", "alle-richtig");
        if (opts.onDone) opts.onDone();
        return;
      }
      p.innerHTML = T(`${r} von ${n} richtig. Du brauchst ${need}.`);
      const tipp = document.createElement("p");
      tipp.className = "note";
      tipp.textContent = T("Schau in den Reitern davor noch einmal nach. Die neue Runde hat andere Fragen.");
      const row = document.createElement("div");
      row.className = "btn-row";
      const neu = knopf("↻ Neue Runde");
      neu.addEventListener("click", () => neueRunde(true));
      row.appendChild(neu);
      el.append(tipp, row);
    }

    const ok = st && Array.isArray(st.runde) && st.runde.length === n
      && st.runde.every(([k, ord]) => pool[k] && ord.length === pool[k].options.length);
    if (ok) { vorher = st.runde.map(([k]) => k).sort().join(); zeige(false); } else neueRunde(false);
  }

  /**
   * Hilfe-Leiter: Tipp 1 → Tipp 2 → … → Lösung. Jede Stufe erst nach Klick.
   * steps = ["Tipp 1", "Tipp 2", "Lösung: …"] (die letzte Stufe heißt „Lösung zeigen“)
   */
  function hints(el, steps) {
    el.classList.add("hints");
    const list = document.createElement("ol");
    list.className = "hints-list";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn secondary";
    let n = 0;
    const label = () => {
      btn.textContent = T(n === steps.length - 1 ? "🔑 Lösung zeigen" : `💡 Tipp ${n + 1}`);
    };
    btn.addEventListener("click", () => {
      const li = document.createElement("li");
      li.innerHTML = T(steps[n]);
      if (n === steps.length - 1) li.className = "hints-sol";
      list.appendChild(li);
      n++;
      if (n >= steps.length) btn.remove(); else label();
    });
    label();
    el.appendChild(list);
    el.appendChild(btn);
  }

  /** Abhak-Liste (z. B. „Mein Projekt ist fertig, wenn …“), die sich das Gerät merkt (nur lokal, nichts wird gesendet). */
  function checklist(el, key) {
    el.querySelectorAll("input[type=checkbox]").forEach((cb, i) => {
      const k = `scratch-${key}-${i}`;
      cb.checked = store.get(k) === "1";
      cb.addEventListener("change", () => store.set(k, cb.checked ? "1" : "0"));
    });
  }

  /**
   * Start-Check (Diagnose): eine Aufgabe nach der anderen, ein Versuch, keine Note.
   * Am Ende ein Bericht: welche Themen sitzen und wo man nachschlagen soll (mit Link).
   * items = [{ thema, q, html?, options, right, miss, why }                       – Antwort anklicken
   *          { thema, q, buehne: {…Buehne.create-Optionen…} }]                     – auf der Bühne lösen (beliebig oft probieren)
   * opts  = { key: "k6-01", themen: { Name: { href, titel, station? } }, onReport(ergebnis) }
   * Das Ergebnis bleibt nur auf diesem Gerät (localStorage), nichts wird gesendet.
   */
  function diagnose(el, items, opts) {
    const skey = `scratch-check-${opts.key}`;
    const themen = opts.themen || {};
    el.classList.add("diag");
    let res = [];
    let saved = null;
    try { saved = JSON.parse(store.get(skey) || "null"); } catch (e) { saved = null; }

    function report(r) {
      el.innerHTML = "";
      const ok = r.filter(Boolean).length;
      const per = {};
      items.forEach((it, i) => { (per[it.thema] = per[it.thema] || []).push(r[i]); });
      const head = document.createElement("p");
      head.className = "diag-score";
      head.innerHTML = T(`Dein Ergebnis: <strong>${ok} von ${items.length}</strong> Aufgaben richtig.`);
      const list = document.createElement("ul");
      list.className = "diag-report";
      const luecken = [];
      Object.keys(per).forEach((t) => {
        const n = per[t].length, k = per[t].filter(Boolean).length;
        const li = document.createElement("li");
        const th = themen[t] || {};
        if (k === n) { li.className = "sitzt"; li.innerHTML = `<span class="diag-ico">✔</span><span><strong>${T(t)}</strong> – ${T("sitzt.")}</span>`; }
        else {
          luecken.push(t);
          li.className = "luecke";
          li.innerHTML = `<span class="diag-ico">↺</span><span><strong>${T(t)}</strong> – ${T(`${k} von ${n} richtig.`)} `
            + (th.href ? `${T("Schlag nach:")} <a href="${th.href}">${T(th.titel || th.href)}</a>` : "")
            + (th.station ? ` · ${T("Üb hier:")} <a href="#${th.station}">${T(th.stationTitel || "Station")}</a>` : "")
            + "</span>";
        }
        list.appendChild(li);
      });
      const end = document.createElement("p");
      end.className = "diag-end";
      end.innerHTML = T(luecken.length
        ? "Klick jetzt auf „Weiter →“ und mach den nächsten Schritt fertig. Danach übst du die Themen, die noch nicht sitzen: Die Links führen zur passenden Lektion vom letzten Jahr und zu einer Station im Übungsblock."
        : "🏆 Alles sitzt! Klick jetzt auf „Weiter →“ und mach den nächsten Schritt fertig. Danach geht es im Übungsblock mit der Plus-Aufgabe weiter.");
      const again = document.createElement("button");
      again.type = "button"; again.className = "btn secondary";
      again.textContent = T("↺ Start-Check noch einmal machen");
      again.addEventListener("click", () => { store.set(skey, ""); res = []; show(0); el.scrollIntoView({ block: "start" }); if (opts.onReport) opts.onReport(null); });
      el.append(head, list, end, again);
      if (opts.onReport) opts.onReport({ richtig: ok, von: items.length, luecken });
    }

    function show(i) {
      if (i >= items.length) { store.set(skey, JSON.stringify(res)); report(res); return; }
      const it = items[i];
      el.innerHTML = "";
      const step = document.createElement("p");
      step.className = "diag-step";
      step.innerHTML = `${T(`Aufgabe ${i + 1} von ${items.length}`)} <span class="chip">${T(it.thema)}</span>`;
      const bar = document.createElement("div");
      bar.className = "diag-bar";
      bar.innerHTML = `<span style="width:${Math.round(100 * i / items.length)}%"></span>`;
      const q = document.createElement("p");
      q.className = "quiz-q";
      q.innerHTML = T(it.q);
      el.append(bar, step, q);
      if (it.html) { const x = document.createElement("div"); x.className = "quiz-extra"; x.innerHTML = it.html; el.appendChild(x); }
      const fb = document.createElement("p");
      fb.className = "fb";
      fb.setAttribute("aria-live", "polite");
      const next = document.createElement("button");
      next.type = "button"; next.className = "btn diag-next";
      const go = (ok) => { res[i] = ok; show(i + 1); el.scrollIntoView({ block: "start" }); };
      if (it.buehne) {
        let geloest = false;
        const host = document.createElement("div");
        el.appendChild(host);
        next.className = "btn secondary diag-next";
        next.textContent = T("Weiß ich nicht – weiter →");
        const cfg = Object.assign({}, it.buehne, {
          onRun(tr, ok, api) {
            if (it.buehne.onRun) it.buehne.onRun(tr, ok, api);
            if (ok && !geloest) { geloest = true; next.className = "btn diag-next"; next.textContent = T("Weiter →"); }
          },
        });
        window.Buehne.create(host, cfg);
        next.addEventListener("click", () => go(geloest));
        el.append(next);
        return;
      }
      const box = document.createElement("div");
      box.className = "choices";
      let answered = null;
      mischen(it.options.length).forEach((oi) => {         // Antworten gemischt, oi = Nummer in der Liste der Seite
        const opt = it.options[oi];
        const b = document.createElement("button");
        b.type = "button"; b.className = "choice"; b.innerHTML = opt; b.dataset.i = oi;
        b.addEventListener("click", () => {
          if (answered !== null) return;
          answered = oi === it.right;
          box.querySelectorAll("button").forEach((x) => { x.disabled = true; if (+x.dataset.i === it.right) x.classList.add("right"); });
          if (!answered) b.classList.add("wrong");
          const miss = !answered && it.miss && it.miss[oi] ? T(it.miss[oi]) + " " : "";
          feedback(fb, T(answered ? "✔ Richtig!" : "✘ Nicht ganz.") + " " + miss + T(it.why || ""), answered ? "ok" : "hint");
          next.hidden = false;
        });
        box.appendChild(b);
      });
      next.textContent = T(i === items.length - 1 ? "Zum Bericht →" : "Weiter →");
      next.hidden = true;
      next.addEventListener("click", () => go(answered));
      el.append(box, fb, next);
    }

    if (Array.isArray(saved) && saved.length === items.length) { res = saved; report(saved); }
    else {
      const start = document.createElement("button");
      start.type = "button"; start.className = "btn";
      start.textContent = T("Start-Check beginnen");
      start.addEventListener("click", () => show(0));
      el.appendChild(start);
    }
  }

  /* Die Startseite öffnet beim nächsten Mal gleich die Klasse der zuletzt besuchten Lektion. */
  const jg = location.pathname.match(/\/(k\d)\/[^/]+\.html$/);
  if (jg) store.set("scratch-klasse", jg[1]);

  /* Scratch-Wörter: Wer die Sprachhilfe benutzt, sieht die Wortliste gleich aufgeklappt. */
  document.addEventListener("DOMContentLoaded", () => {
    if (document.documentElement.lang && document.documentElement.lang !== "de") {
      document.querySelectorAll("details.woerter").forEach((d) => { d.open = true; });
    }
  });

  window.Kurs = { feedback, pick, quiz, kurzCheck, hints, checklist, diagnose, store, sitzung };
})();

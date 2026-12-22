/* Scratch-Kurs · Register: Lernblock und Übungsblock als Reiter (übernommen aus dem Calc- und SQL-Kurs).

   Register(box)      – LERNBLOCK: Immer nur ein Schritt ist offen, spätere Reiter sind grau.
                        „Weiter“ erscheint, sobald der Schritt bearbeitet ist – das erkennt das Skript selbst:
                        alle Auswahlfragen beantwortet (.choices), alle Lernbausteine gelöst (.schrittweise), alle prüfbaren Bühnen gelöst (Robo hat die Aufgabe geschafft),
                        bei data-richtig zusätzlich der Kurz-Check ganz richtig. Reine Erklärschritte: „Weiter“ sofort.
                        data-wait(="eigener Wartetext") + Register.done(id) für Sonderfälle, data-frei = nie sperren.
                        Erledigte Reiter werden grün und lassen sich wieder öffnen.
   Register.frei(box) – ÜBUNGSBLOCK: alle Reiter immer offen, frei hin und her springen (die Schulbrowser merken sich
                        den Stand der Vorwoche nicht; Üben zu Hause). Gelöste Übungen bekommen ein ✔ am Reiter.
                        Farbe je Reiter über data-stufe: pflicht (grün) · plus (orange) · frei (lila) · echt (Scratch).

   Reitername: data-tab am Abschnitt (kurz!), sonst der Text der Überschrift.
   Lizenz: CC BY-SA 4.0 · herrseibert.de · Erstellt von der KI Claude von Anthropic. */
(function () {
  "use strict";
  const T = (x) => (window.T ? window.T(x) : x);

  /* Eine Bühne gilt als gelöst, sobald sie einmal „geschafft“ gemeldet hat – auch wenn danach weiter probiert wird. */
  const markiereGeloest = (root) => root.querySelectorAll(".buehne-fb.ok").forEach((f) => {
    const b = f.closest(".buehne");
    // nur setzen, wenn noch nicht da – sonst meldet der Beobachter jede Änderung erneut (Endlosschleife)
    if (b && !b.classList.contains("geloest")) b.classList.add("geloest");
  });
  // Nur Bühnen mit Ziel oder Prüfung halten „Weiter“ zurück – nicht die zum freien Ausprobieren und nicht die im Start-Check.
  const pruefbar = (p) => [...p.querySelectorAll(".buehne.buehne-pruefbar")].filter((b) => !b.closest(".diag"));
  const beobachte = (el, fn) => {
    new MutationObserver(fn).observe(el, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "disabled"] });
    setTimeout(fn, 0);
  };
  function tabLabel(p, i) {
    const h = p.querySelector("h2");
    const no = (h && h.querySelector(".step-no") || {}).textContent || String(i + 1);
    let text = p.dataset.tab ? T(p.dataset.tab) : "";
    if (!text && h) {
      const c = h.cloneNode(true);
      c.querySelectorAll(".step-no, .chip, .badge").forEach((x) => x.remove());
      text = c.innerHTML.trim();
    }
    return { no, text };
  }

  /* ---------- Lernblock ---------- */
  function Register(box, opts = {}) {
    const store = window.Kurs.store;
    const key = "register:" + (opts.key || location.pathname);
    const panels = Array.from(box.children).filter((e) => e.matches("section"));
    const aufgabeDrin = (p) => p.querySelector(".choices, .quiz, .diag, .schrittweise") || pruefbar(p).length;
    const auto = new Set(panels.filter((p) => !p.hasAttribute("data-wait") && !p.hasAttribute("data-frei") && aufgabeDrin(p)).map((p) => p.id));
    const wait = new Set(panels.filter((p) => p.hasAttribute("data-wait") || auto.has(p.id)).map((p) => p.id));
    // Quiz/Kurz-Check zeigen eine Frage nach der anderen: dort zählt erst .quiz-fertig, nicht die gerade sichtbaren Knöpfe.
    const erledigt = (p) => [...p.querySelectorAll(".choices")].filter((c) => !c.closest(".quiz")).every((c) => [...c.querySelectorAll(".choice")].every((b) => b.disabled))
      && [...p.querySelectorAll(".quiz")].every((q) => q.classList.contains("quiz-fertig"))
      && [...p.querySelectorAll(".schrittweise")].every((q) => q.classList.contains("fertig"))   // Lernbausteine (bausteine.js)
      && pruefbar(p).every((b) => b.classList.contains("geloest"))
      && (!p.hasAttribute("data-richtig") || [...p.querySelectorAll(".quiz")].every((q) => q.classList.contains("alle-richtig")))
      && [...p.querySelectorAll(".diag")].every((x) => x.querySelector(".diag-score"));   // Start-Check: erst wenn der Bericht da ist
    let saved = {};
    try { saved = JSON.parse(store.get(key) || "{}"); } catch (e) { saved = {}; }
    const done = new Set((saved.done || []).filter((id) => wait.has(id)));
    panels.forEach((p) => { if (!wait.has(p.id)) done.add(p.id); });
    let reached = Math.min(Math.max(saved.reached || 0, 0), panels.length - 1);
    let cur = reached;
    const save = () => store.set(key, JSON.stringify({ reached, done: [...done].filter((id) => wait.has(id)) }));

    const bar = document.createElement("div");
    bar.className = "reg-tabs";
    bar.setAttribute("role", "tablist");
    bar.setAttribute("aria-label", T("Lernschritte"));

    const tabs = panels.map((p, i) => {
      const { no, text } = tabLabel(p, i);
      const b = document.createElement("button");
      b.type = "button";
      b.className = "reg-tab";
      b.id = "reg-tab-" + p.id;
      b.setAttribute("role", "tab");
      b.setAttribute("aria-controls", p.id);
      b.innerHTML = `<span class="reg-no">${no}</span><span class="reg-label">${text}</span>`;
      b.title = b.querySelector(".reg-label").textContent.trim();
      b.addEventListener("click", () => { if (i <= reached) show(i, false); });

      p.classList.add("reg-panel");
      p.setAttribute("role", "tabpanel");
      p.setAttribute("aria-labelledby", b.id);
      const last = i === panels.length - 1;
      const nav = document.createElement("div");
      nav.className = "reg-next";
      const nb = document.createElement("button");
      nb.type = "button";
      nb.className = "btn";
      nb.textContent = last ? T("Weiter zum Üben ↓") : T("Weiter →");
      nb.addEventListener("click", () => {
        if (last) {
          tabs.forEach((t) => t.b.classList.toggle("passed", done.has(t.p.id)));
          zuklappen(true);   // Lernblock geschafft: zur grünen Leiste zusammenklappen, der Bildschirm ist frei fürs Üben
          const after = opts.after && document.getElementById(opts.after);
          if (after) after.scrollIntoView({ behavior: "smooth", block: "start" });
          return;
        }
        reached = Math.max(reached, i + 1);
        save();
        show(i + 1, true);
      });
      const warte = document.createElement("p");
      warte.className = "reg-warte";
      warte.textContent = T(p.dataset.wait ? p.dataset.wait : p.querySelector(".diag") ? "„Weiter“ kommt, wenn du den Start-Check fertig hast."
        : p.querySelector(".kurz-check") ? "„Weiter“ kommt, wenn du den Kurz-Check geschafft hast."
        : p.hasAttribute("data-richtig") ? "„Weiter“ kommt, wenn alle Antworten richtig sind."
        : pruefbar(p).length ? "„Weiter“ kommt, wenn Robo die Aufgabe geschafft hat."
        : p.querySelector(".schrittweise") ? (p.querySelector(".choices") ? "„Weiter“ kommt, wenn du alles beantwortet und gelöst hast." : "„Weiter“ kommt, wenn du die Aufgabe gelöst hast.")
        : "„Weiter“ kommt, wenn du alle Fragen beantwortet hast.");
      nav.append(warte, nb);
      p.appendChild(nav);
      return { b, nav, nb, warte, p };
    });
    bar.append(...tabs.map((t) => t.b));
    if (opts.nr) {   // Lektionsnummer rechts: Die Lehrkraft sieht im Vorbeigehen, ob die richtige Lektion offen ist
      const nr = document.createElement("span");
      nr.className = "reg-nr";
      nr.textContent = opts.nr;
      nr.setAttribute("aria-hidden", "true");
      bar.appendChild(nr);
    }
    box.prepend(bar);
    box.classList.add("register");

    // Übungsblock (opts.after) erst nach dem Kurz-Check offen – sonst weichen Schüler nach unten aus
    // (16.12.2026, wie im Calc-Kurs). „Trotzdem öffnen“ geht immer, färbt den Block aber in Warnfarbe:
    // Die Lehrkraft sieht es vom Pult aus. Die Freischaltung hat einen eigenen Speicher und bleibt.
    // Lektionen ohne Kurz-Check (data-richtig) – Start-Checks, K5/08 – bleiben wie bisher offen.
    const checkP = panels.find((p) => p.hasAttribute("data-richtig"));
    const ueben = checkP && opts.after ? document.getElementById(opts.after) : null;
    const freiKey = "ueben-frei:" + (opts.key || location.pathname);
    const trotzKey = "ueben-trotzdem:" + (opts.key || location.pathname);
    const istFrei = () => store.get(freiKey) === "1";
    function uebenZeigen() {
      if (!ueben) return;
      if (done.has(checkP.id) && !istFrei()) { store.set(freiKey, "1"); store.set(trotzKey, ""); }
      const frei = istFrei();
      const trotz = !frei && store.get(trotzKey) === "1";
      ueben.classList.toggle("ue-zu", !frei && !trotz);
      ueben.classList.toggle("ue-warn", trotz);
    }
    if (ueben) {
      const sperre = document.createElement("div");
      sperre.className = "ue-sperre";
      sperre.innerHTML = `<p class="ue-sperre-titel">🔒 ${T("Mach zuerst den Lernblock oben fertig.")}</p>` +
        `<p>${T("Die Übungen gehen auf, sobald du den Kurz-Check geschafft hast.")}</p>` +
        `<button type="button" class="btn secondary ue-trotzdem">${T("Trotzdem öffnen")}</button>`;
      const warn = document.createElement("div");   // mit Knopf zurück: Wer nur schauen wollte, klappt wieder zu
      warn.className = "ue-warnung";
      warn.innerHTML = `<span>⚠ ${T("Der Lernblock oben ist noch nicht fertig.")}</span>` +
        `<button type="button" class="btn secondary ue-wieder-zu">${T("Wieder zuklappen")}</button>`;
      warn.querySelector(".ue-wieder-zu").addEventListener("click", () => {
        store.set(trotzKey, "");
        uebenZeigen();
        if (ueben.getBoundingClientRect().top < 0) ueben.scrollIntoView({ block: "start" });
      });
      const h2 = ueben.querySelector("h2");
      if (h2) h2.after(sperre, warn); else ueben.prepend(sperre, warn);
      sperre.querySelector(".ue-trotzdem").addEventListener("click", () => {
        store.set(trotzKey, "1");
        uebenZeigen();
      });
    }

    // Nach „Weiter zum Üben ↓“ klappt der Lernblock zur grünen Leiste zusammen. Sie bleibt stehen,
    // damit man beim Üben noch einmal nachschauen kann (Stand nur für diesen Tab).
    const memZu = window.Kurs.sitzung("lernblock-zu");
    const zuLeiste = document.createElement("div");
    zuLeiste.className = "reg-zu-leiste";
    zuLeiste.innerHTML = `<span class="reg-zu-text">✔ ${T("Lernblock geschafft")}${opts.nr ? " · " + opts.nr : ""}</span>` +
      `<button type="button" class="btn secondary">${T("Lernblock wieder aufklappen")}</button>`;
    box.prepend(zuLeiste);
    function zuklappen(zu) {
      zu = !!(zu && (!ueben || istFrei()));
      box.classList.toggle("reg-zu", zu);
      memZu.set(zu);
    }
    zuLeiste.querySelector("button").addEventListener("click", () => {
      zuklappen(false);
      show(cur, false);
      bar.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    function refresh() {
      tabs.forEach((t, i) => {
        const locked = i > reached;
        t.b.disabled = locked;
        t.b.classList.toggle("locked", locked);
        t.b.classList.toggle("passed", i < reached && done.has(t.p.id));
        t.b.classList.toggle("active", i === cur);
        t.b.setAttribute("aria-selected", i === cur ? "true" : "false");
        t.b.tabIndex = i === cur ? 0 : -1;
        t.p.hidden = i !== cur;
        const ok = done.has(t.p.id);
        t.nb.hidden = !ok;
        t.warte.hidden = ok;
      });
    }
    function show(i, scroll) {
      cur = i;
      refresh();
      tabs[i].b.scrollIntoView({ block: "nearest", inline: "nearest" });
      if (scroll && bar.getBoundingClientRect().top < 0) bar.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    bar.addEventListener("keydown", (ev) => {
      const d = ev.key === "ArrowRight" ? 1 : ev.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      const n = cur + (document.dir === "rtl" ? -d : d);
      if (n >= 0 && n <= reached) { show(n, false); tabs[n].b.focus(); ev.preventDefault(); }
    });
    document.addEventListener("register-done", (ev) => {
      const id = ev.detail;
      if (!wait.has(id) || done.has(id)) return;
      done.add(id);
      save();
      refresh();
      uebenZeigen();
    });
    panels.filter((p) => auto.has(p.id)).forEach((p) => beobachte(p, () => {
      markiereGeloest(p);
      if (!done.has(p.id) && erledigt(p)) Register.done(p.id);
    }));
    show(cur, false);
    uebenZeigen();
    if (memZu.get()) zuklappen(true);
  }

  /** Meldet: Schritt mit dieser id ist bearbeitet – „Weiter“ erscheint. */
  Register.done = (id) => document.dispatchEvent(new CustomEvent("register-done", { detail: id }));

  /* ---------- Übungsblock: alle Reiter offen ---------- */
  Register.frei = function (box) {
    const panels = Array.from(box.children).filter((e) => e.matches("section"));
    const bar = document.createElement("div");
    bar.className = "reg-tabs reg-frei";
    bar.setAttribute("role", "tablist");
    bar.setAttribute("aria-label", T("Übungen"));
    let cur = 0;
    const tabs = panels.map((p, i) => {
      const { text } = tabLabel(p, i);
      const b = document.createElement("button");
      b.type = "button";
      b.className = "reg-tab stufe-" + (p.dataset.stufe || "frei");
      b.id = "reg-tab-" + p.id;
      b.setAttribute("role", "tab");
      b.setAttribute("aria-controls", p.id);
      b.innerHTML = `<span class="reg-label">${text}</span><span class="reg-fuer">${T("für dich")}</span><span class="reg-ok" aria-label="${T("geschafft")}">✔</span>`;
      b.addEventListener("click", () => show(i));
      p.classList.add("reg-panel");
      p.setAttribute("role", "tabpanel");
      p.setAttribute("aria-labelledby", b.id);
      beobachte(p, () => {
        markiereGeloest(p);
        const pb = pruefbar(p);
        const ok = pb.length > 0 && pb.every((x) => x.classList.contains("geloest"));
        if (ok !== b.classList.contains("geschafft")) b.classList.toggle("geschafft", ok);
        const fuerDich = p.classList.contains("ist-empfohlen");   // Start-Check: Station passt zu einer Lücke
        if (fuerDich !== b.classList.contains("fuer-dich")) b.classList.toggle("fuer-dich", fuerDich);
      });
      return { b, p };
    });
    bar.append(...tabs.map((t) => t.b));
    const anker = panels[0];
    anker.parentNode.insertBefore(bar, anker);
    box.classList.add("register", "register-frei");
    function show(i) {
      cur = i;
      tabs.forEach((t, j) => {
        t.b.classList.toggle("active", j === i);
        t.b.setAttribute("aria-selected", j === i ? "true" : "false");
        t.b.tabIndex = j === i ? 0 : -1;
        t.p.hidden = j !== i;
      });
    }
    bar.addEventListener("keydown", (ev) => {
      const d = ev.key === "ArrowRight" ? 1 : ev.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      const n = (cur + d + tabs.length) % tabs.length;
      show(n); tabs[n].b.focus(); ev.preventDefault();
    });
    show(0);
    // Links auf etwas im Übungsblock (z. B. „Üb hier: Station B“ im Start-Check-Bericht) öffnen den passenden Reiter
    const oeffne = (id) => {
      const ziel = id && document.getElementById(id);
      const i = ziel ? tabs.findIndex((t) => t.p.contains(ziel)) : -1;
      if (i < 0) return false;
      show(i);
      ziel.scrollIntoView({ behavior: "smooth", block: "start" });
      return true;
    };
    document.addEventListener("click", (ev) => {
      const a = ev.target.closest('a[href^="#"]');
      if (a && oeffne(decodeURIComponent(a.getAttribute("href").slice(1)))) ev.preventDefault();
    });
    window.addEventListener("hashchange", () => oeffne(decodeURIComponent(location.hash.slice(1))));
    if (location.hash) setTimeout(() => oeffne(decodeURIComponent(location.hash.slice(1))), 0);
  };

  window.Register = Register;
})();

/* Kurzfilm mit Untertiteln (höchstens 30 Sekunden und 3 MB je Datei, ohne Ton). Läuft nie von selbst: Start ist immer ein Klick.

   Film(el, { datei: "../assets/filme/ballon-2", alt, saetze: [[0, …], [15, ""], …], danach })
     alt     Beschreibung für Vorlesegeräte
     datei   ohne Endung; dazu gehören .mp4, .webm, -anfang.jpg und -ende.jpg
     saetze  Untertitel, ab Sekunde; "" = kein Satz. Der letzte bleibt stehen.
     danach  Element, das erst nach dem Film (oder nach „Überspringen“) erscheint
   Lädt der Film nicht, stehen das Schlussbild und der letzte Satz da, und „danach“ ist offen. */
(() => {
  "use strict";
  const T = (x) => (window.T ? window.T(x) : x);
  window.Film = (el, o) => {
    el.classList.add("film");
    el.innerHTML = `<div class="film-bild"><video playsinline muted preload="none" width="780" height="520" poster="${o.datei}-anfang.jpg">
      <source src="${o.datei}.mp4" type="video/mp4"><source src="${o.datei}.webm" type="video/webm"></video>
      <button type="button" class="film-start">${T("▶ Film ansehen")}</button></div>
      <p class="film-satz"></p>
      <div class="film-knopf"><button type="button" class="btn secondary film-pause" hidden></button>
      <button type="button" class="btn secondary film-weg">${T("Überspringen")}</button></div>`;
    const v = el.querySelector("video"), start = el.querySelector(".film-start"), satz = el.querySelector(".film-satz"),
      pause = el.querySelector(".film-pause"), weg = el.querySelector(".film-weg");
    v.setAttribute("aria-label", T(o.alt));
    v.muted = true;
    const zeige = (t) => {
      let s = "";
      o.saetze.forEach(([ab, text]) => { if (t >= ab) s = text; });
      const neu = s ? T(s) : "";
      if (satz.textContent !== neu) satz.textContent = neu;
    };
    const offen = () => { if (o.danach) o.danach.hidden = false; weg.hidden = true; };
    const schluss = () => {                                   // ohne Film: Schlussbild und letzter Satz
      if (el.classList.contains("film-aus")) return;
      el.classList.add("film-aus");
      v.pause(); v.hidden = true; start.hidden = true; pause.hidden = true;
      const b = new Image(); b.src = o.datei + "-ende.jpg"; b.alt = T(o.alt); b.width = 780; b.height = 520;
      v.after(b); zeige(Infinity); offen();
    };
    let uhr = 0;
    const lauf = () => { zeige(v.currentTime); if (!v.paused && !v.ended) uhr = requestAnimationFrame(lauf); };
    const los = () => {
      start.hidden = true;
      const p = v.play();
      if (p) p.catch((e) => { if (e.name !== "AbortError") schluss(); });
    };
    start.addEventListener("click", los);
    v.addEventListener("click", () => { if (v.ended || v.paused) los(); else v.pause(); });
    v.addEventListener("play", () => { pause.hidden = false; pause.textContent = T("⏸ Pause"); cancelAnimationFrame(uhr); lauf(); });
    v.addEventListener("timeupdate", () => { if (!v.ended) zeige(v.currentTime); });   // falls das Fenster im Hintergrund liegt
    v.addEventListener("pause", () => { if (!v.ended) pause.textContent = T("▶ Weiter ansehen"); });
    v.addEventListener("ended", () => { zeige(Infinity); pause.textContent = T("↻ Noch einmal ansehen"); offen(); });
    v.addEventListener("error", schluss);
    v.lastElementChild.addEventListener("error", schluss);
    pause.addEventListener("click", () => { if (v.paused || v.ended) los(); else v.pause(); });
    weg.addEventListener("click", () => { v.pause(); start.hidden = false; offen(); });
    zeige(0);
  };
})();

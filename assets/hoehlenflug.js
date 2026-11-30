/* Höhlenflug – das Spiel der Klasse 9, gebaut aus eigenen Blöcken (Teilmethoden), für die Übungsbühne.
   Eine Drohne fliegt durch eine Höhle: Wände kosten Energie, drei Energiezellen einsammeln, dann zählt das Tor.
   Benutzt in k9/01 (Ausblick) und k9/04 (Spiel untersuchen); Vorlage für das Spiel in Scratch (k9/05–08).
   Lizenz: CC BY-SA 4.0 · herrseibert.de · Erstellt von der KI Claude von Anthropic. */
(function () {
  "use strict";
  const B = window.Buehne;
  B.eigenerBlock("hf_start", "starte Spiel");
  B.eigenerBlock("hf_steuere", "steuere Drohne (Tempo)", { Tempo: 4 });
  B.eigenerBlock("hf_waende", "prüfe Wände");
  B.eigenerBlock("hf_ziel", "prüfe Ziel");

  const START = { x: -200, y: 0, dir: 90 };
  const KOSTUEME = [{ name: "Drohne-a", art: "drohne", pose: 0 }, { name: "Drohne-b", art: "drohne", pose: 1 }];
  // Höhle: Decke, Boden, drei Felsen (lila) und das Tor (grün)
  const HOEHLE = [[-240, 150, 240, 180, "lila"], [-240, -180, 240, -150, "lila"],
    [-130, 0, -100, 150, "lila"], [-20, -150, 10, 30, "lila"], [80, -20, 110, 150, "lila"], [215, -45, 240, 45, "gruen"]];
  const ZELLEN = [[-115, -90], [-5, 95], [95, -90]];

  /** Die Definitionen. Mit lock = true sind die Blöcke festgenagelt (zum Lesen und Ändern von Zahlen). */
  function defs(lock) {
    const L = (op) => (lock ? "!" : "") + op;
    const zurueck = [L("goto"), -200, 0];
    return {
      start: [[L("def:hf_start")], [L("setvar"), "Energie", 3], [L("setvar"), "Zellen", 0], zurueck],
      steuere: [[L("def:hf_steuere")],
        [L("if"), [L("keypressed"), "rechts"], [[L("changex"), [L("param"), "Tempo"]]]],
        [L("if"), [L("keypressed"), "links"], [[L("changex"), [L("mul"), [L("param"), "Tempo"], -1]]]],
        [L("if"), [L("keypressed"), "oben"], [[L("changey"), [L("param"), "Tempo"]]]],
        [L("if"), [L("keypressed"), "unten"], [[L("changey"), [L("mul"), [L("param"), "Tempo"], -1]]]]],
      waende: [[L("def:hf_waende")],
        [L("if"), [L("color"), "lila"], [[L("changevar"), "Energie", -1], zurueck,
          [L("if"), [L("eq"), [L("var"), "Energie"], 0], [[L("say"), "Game over", 2], [L("stop"), "alles"]]]]]],
      ziel: [[L("def:hf_ziel")],
        [L("if"), [L("color"), "gruen"], [[L("ifelse"), [L("eq"), [L("var"), "Zellen"], 3],
          [[L("say"), "Geschafft!", 2], [L("stop"), "alles"]],
          [[L("changex"), -40], [L("say"), "Erst alle Zellen einsammeln.", 1]]]]]],
    };
  }
  const HAUPT = (lock) => [(lock ? "!" : "") + "flag", [(lock ? "!" : "") + "hf_start"],
    [(lock ? "!" : "") + "forever", [[(lock ? "!" : "") + "hf_steuere", 4], [(lock ? "!" : "") + "hf_waende"], [(lock ? "!" : "") + "hf_ziel"]]]];

  /** Bühnen-Einstellungen für das ganze Spiel; extra überschreibt (z. B. scripts, check). */
  function config(extra) {
    const d = defs(true);
    return Object.assign({
      mode: "lesen", echtzeit: true, hintergrund: "#141a2b", felder: HOEHLE,
      objekte: ZELLEN.map(([x, y]) => ({ name: "Zelle", art: "zelle", x, y, fangen: "weg" })), zaehler: "Zellen",
      variablen: { Energie: 3, Zellen: 0 }, kostueme: KOSTUEME, figurName: "Drohne", drehtyp: "links-rechts", start: START,
      scripts: [HAUPT(true), d.start, d.steuere, d.waende, d.ziel],
    }, extra || {});
  }
  window.Hoehlenflug = { START, KOSTUEME, HOEHLE, ZELLEN, defs, HAUPT, config };
})();

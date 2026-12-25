/* Laufsteg auf der Startseite: Robo und der Bot laufen oben auf der Reiterleiste hin und her (Idee der Lehrkraft, 25.12.2026).
   Alles gezeichnet, keine Bilddateien. Nach jedem Auftritt eine Pause; ab und zu eine Überraschung; Kleidung und Wetter nach Datum.
   Rücksicht: Knopf zum Anhalten (gemerkt im Browser), bei „weniger Bewegung“ stehen beide still, läuft nur, wenn sichtbar.
   Klasse 8 und 9 bekommen eine eigene Mischung (docs/laufsteg-befragung.md): keine Hüte, Bot ohne Winken, mehr Pannen, späterer Start.
   Zum Prüfen: ?datum=2027-07-15 stellt den Tag, ?auftritt=ball spielt nur diesen, ?eilig kürzt die Pausen. */
(function () {
  const leiste = document.querySelector(".jg-tabs");
  if (!leiste || !window.requestAnimationFrame) return;
  const T = (x) => (window.T ? window.T(x) : x);
  const S = window.Kurs && window.Kurs.store, frage = new URLSearchParams(location.search);
  const ruhig = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const zufall = (a, b) => a + Math.random() * (b - a), eins = (l) => l[Math.floor(Math.random() * l.length)];
  const reiter = [...leiste.querySelectorAll('[data-jg="k8"], [data-jg="k9"]')], gross = () => reiter.some((t) => t.getAttribute("aria-selected") === "true");
  const D = "#2b3a55", O = "#ff8c42", G = "#ffcf3f";

  /* ---- Jahreszeit: von oben nach unten, die erste passende gilt. Tage als „Monat-Tag“ (auch über Neujahr) oder Abstand zum Ostersonntag */
  const ZEITEN = [
    { name: "silvester", von: "12-31", bis: "01-01", hut: "party", faellt: "konfetti" },
    { name: "weihnachten", von: "12-01", bis: "12-30", hut: "weihnacht", faellt: "schnee", dabei: ["schlitten"] },
    { name: "fasching", ostern: [-52, -47], hut: "party", faellt: "konfetti" },
    { name: "ostern", ostern: [-7, 1], hut: "hase", dabei: ["eier"] },
    { name: "winter", von: "01-02", bis: "02-29", hut: "muetze", faellt: "schnee", dabei: ["schlitten"] },
    { name: "sommer", von: "06-01", bis: "08-31", hut: "stroh" },
    { name: "herbst", von: "09-20", bis: "11-30", hut: "schal", faellt: "blatt", dabei: ["schirm"] },
    { name: "sonst", hut: "" },
  ];
  const heute = /^\d{4}-\d\d-\d\d$/.test(frage.get("datum") || "") ? new Date(frage.get("datum") + "T12:00") : new Date();
  function ostern(j) {                                    // Gauß, nach Lichtenberg
    const k = Math.floor(j / 100), m = 15 + Math.floor((3 * k + 3) / 4) - Math.floor((8 * k + 13) / 25), s = 2 - Math.floor((3 * k + 3) / 4), a = j % 19,
      d = (19 * a + m) % 30, r = Math.floor((d + Math.floor(a / 11)) / 29), og = 21 + d - r, sz = 7 - (j + Math.floor(j / 4) + s) % 7;
    return new Date(j, 2, og + 7 - (og - sz) % 7, 12);
  }
  const zeit = ZEITEN.find((z) => {
    if (z.ostern) { const n = Math.round((new Date(heute.getFullYear(), heute.getMonth(), heute.getDate(), 12) - ostern(heute.getFullYear())) / 864e5); return n >= z.ostern[0] && n <= z.ostern[1]; }
    if (!z.von) return true;
    const t = String(heute.getMonth() + 1).padStart(2, "0") + "-" + String(heute.getDate()).padStart(2, "0");
    return z.von <= z.bis ? t >= z.von && t <= z.bis : t >= z.von || t <= z.bis;
  });

  /* ---- Zeichnungen. Alle schauen nach rechts, Füße bei y = 75. (0,0) der Hüte = Mitte oben am Kopf */
  const HUT = {
    weihnacht: `<path d="M-17 1 Q-10 -21 12 -19 Q20 -17 24 -5 Q14 -10 15 1 Z" fill="#d93a3f" stroke="${D}" stroke-width="2.5" stroke-linejoin="round"/><rect x="-20" y="-3" width="39" height="8" rx="4" fill="#fff" stroke="${D}" stroke-width="2.5"/><circle cx="24" cy="-3" r="4.5" fill="#fff" stroke="${D}" stroke-width="2.5"/>`,
    muetze: `<path d="M-17 1 Q-16 -17 0 -17 Q16 -17 17 1 Z" fill="#3d7cf5" stroke="${D}" stroke-width="2.5"/><path d="M-9 -13 V-1 M0 -16 V-1 M9 -13 V-1" stroke="#a9c5ff" stroke-width="2.5"/><rect x="-20" y="-3" width="40" height="8" rx="4" fill="#a9c5ff" stroke="${D}" stroke-width="2.5"/><circle cx="0" cy="-19" r="5" fill="#fff" stroke="${D}" stroke-width="2.5"/>`,
    party: `<path d="M-12 2 L1 -24 L13 2 Z" fill="#a64ddb" stroke="${D}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="-2" cy="-4" r="2.4" fill="${G}"/><circle cx="4" cy="-9" r="2.2" fill="#5fe0a0"/><circle cx="6" cy="-1" r="2.2" fill="#fff"/><circle cx="1" cy="-24" r="4" fill="${G}" stroke="${D}" stroke-width="2"/>`,
    // keine Sonnenbrille: am Bot sähe sie aus wie ein Visier (die erste Gestalt wirkte militärisch)
    stroh: `<path d="M-13 0 Q-13 -15 0 -15 Q13 -15 13 0 Z" fill="#f2cf72" stroke="${D}" stroke-width="2.5"/><path d="M-13 -5 H13 V0 H-13 Z" fill="#e5484d"/><rect x="-26" y="-2" width="52" height="6.5" rx="3.2" fill="#f2cf72" stroke="${D}" stroke-width="2.5"/>`,
    hase: `<path d="M-6 2 Q-16 -26 -7 -27 Q1 -26 -1 2 Z M5 2 Q3 -26 12 -26 Q20 -24 11 2 Z" fill="#fff" stroke="${D}" stroke-width="2.5"/><path d="M-5 -3 Q-11 -20 -7 -21 M8 -3 Q8 -20 12 -20" fill="none" stroke="#ff9fb2" stroke-width="3" stroke-linecap="round"/>`,
  };
  const hut = (x, y) => HUT[zeit.hut] && !gross() ? `<g transform="translate(${x} ${y})">${HUT[zeit.hut]}</g>` : "";
  const schal = (x, y, b) => zeit.hut === "schal" ? `<rect x="${x - b / 2}" y="${y - 4}" width="${b}" height="8" rx="4" fill="#d93a3f" stroke="${D}" stroke-width="2"/><path d="M${x - b / 2 + 6} ${y + 2} l-5 14 l8 1 l3 -14 Z" fill="#d93a3f" stroke="${D}" stroke-width="2" stroke-linejoin="round"/>` : "";
  const bogen = (x, y) => `M${x - 2.9} ${y + 2} Q${x} ${y - 5} ${x + 2.9} ${y + 2}`;
  const svg = (inhalt, b = 80, h = 80, extra = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${b} ${h}" ${extra}>${inhalt}</svg>`;
  const glied = (d) => `<path d="${d}" stroke="${D}" stroke-width="7.5"/><path d="${d}" stroke="#a9bbc8" stroke-width="3.5"/>`;
  const rad = (cx) => `<g class="rad" data-m="${cx} 67"><circle cx="${cx}" cy="67" r="7" fill="#5a6b8c" stroke="${D}" stroke-width="3"/><path d="M${cx} 62.5 V71.5 M${cx - 4.5} 67 H${cx + 4.5}" stroke="${D}" stroke-width="2"/></g>`;
  const robo = (farbe = O) => svg(`<g class="kopf" data-m="38 55"><path d="M40 8 V17" stroke="${D}" stroke-width="3"/><circle cx="40" cy="7" r="4.5" fill="${G}" stroke="${D}" stroke-width="2"/>
      <rect x="16" y="17" width="44" height="36" rx="11" fill="${farbe}" stroke="${D}" stroke-width="3"/><rect x="25" y="24" width="30" height="20" rx="6" fill="#fff" stroke="${D}" stroke-width="2"/>
      <g class="auf"><circle cx="40" cy="34" r="3.6" fill="${D}"/><circle cx="50" cy="34" r="3.6" fill="${D}"/><circle cx="41.2" cy="32.8" r="1.1" fill="#fff"/><circle cx="51.2" cy="32.8" r="1.1" fill="#fff"/></g>
      <path class="froh" d="${bogen(38.5, 34)} ${bogen(49, 34)}" fill="none" stroke="${D}" stroke-width="2.6" stroke-linecap="round"/>${hut(38, 18)}</g>
      <rect x="22" y="53" width="32" height="9" rx="4" fill="${D}"/>${schal(38, 54, 36)}${rad(27)}${rad(49)}
      <g class="arm" data-m="55 47"><path d="M55 47 L69 47" stroke="${D}" stroke-width="5" stroke-linecap="round"/><circle cx="71" cy="47" r="4.5" fill="${G}" stroke="${D}" stroke-width="2"/></g>`);
  const schuh = (x) => `<path d="M${x - 4} 75 V70 Q${x - 4} 67 ${x} 67 Q${x + 3} 67 ${x + 5} 69.5 Q${x + 9} 70.5 ${x + 9} 75 Z" fill="${O}" stroke="${D}" stroke-width="2" stroke-linejoin="round"/>`;
  const armBot = (k) => `<g class="${k}" data-m="${k === "arm" ? "50 43" : "31 43"}"><g fill="none" stroke-linecap="round">${glied(k === "arm" ? "M50 43 V56" : "M31 43 V56")}</g><circle cx="${k === "arm" ? 50 : 31}" cy="59" r="4" fill="${O}" stroke="${D}" stroke-width="2"/></g>`;
  const bein = (k, x) => `<g class="${k}" data-m="${x} 57"><g fill="none" stroke-linecap="round">${glied(`M${x} 57 V67`)}</g>${schuh(x)}</g>`;
  const bot = () => svg(`${armBot("arm2")}${bein("bein2", 44)}${bein("bein", 38)}
      <path d="M32 37 H49 Q56 37 55 44 L53 55 Q52 60 47 60 H34 Q29 60 28 55 L26 44 Q25 37 32 37 Z" fill="#4b93a3" stroke="${D}" stroke-width="3"/>
      <g class="kopf" data-m="41 37"><path d="M41 10 V5" stroke="${D}" stroke-width="3"/><circle cx="41" cy="5" r="3.5" fill="${G}" stroke="${D}" stroke-width="2"/>
      <rect x="21" y="10" width="40" height="27" rx="12" fill="#dfe6ef" stroke="${D}" stroke-width="3"/><rect x="31" y="15" width="27" height="17" rx="7" fill="#fff4d6" stroke="${D}" stroke-width="2"/>
      <g class="auf"><ellipse cx="41" cy="23.5" rx="2.3" ry="3.7" fill="${D}"/><ellipse cx="51" cy="23.5" rx="2.3" ry="3.7" fill="${D}"/></g>
      <path class="froh" d="${bogen(39.5, 24)} ${bogen(50.5, 24)}" fill="none" stroke="${D}" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="22" cy="24" r="4.5" fill="#a9bbc8" stroke="${D}" stroke-width="2"/>${hut(41, 11)}</g>${schal(41, 39, 32)}${armBot("arm")}`);
  const pinguin = () => svg(`<ellipse cx="33" cy="73" rx="9" ry="4" fill="#f28c28" stroke="${D}" stroke-width="2"/><ellipse cx="49" cy="73" rx="9" ry="4" fill="#f28c28" stroke="${D}" stroke-width="2"/>
      <path d="M20 68 Q14 36 26 20 Q40 6 55 20 Q65 36 60 68 Q40 76 20 68 Z" fill="#26324a" stroke="#8fa0bd" stroke-width="2"/><path d="M34 69 Q28 42 42 35 Q38 23 48 20 Q58 22 57 34 Q61 52 56 67 Q46 72 34 69 Z" fill="#fff"/>
      <circle cx="49" cy="28" r="5.5" fill="#fff" stroke="${D}" stroke-width="1.5"/><circle cx="50.5" cy="28" r="3" fill="${D}"/><path d="M55 30 L70 35 L55 39 Z" fill="#f28c28" stroke="${D}" stroke-width="1.5"/>
      <g class="arm" data-m="32 40"><path d="M29 38 Q20 54 27 64 Q37 58 36 42 Z" fill="#3a4763" stroke="#8fa0bd" stroke-width="2"/></g>${hut(41, 16)}`);
  const DING = {
    ball: [svg(`<circle cx="20" cy="20" r="17" fill="#e5484d" stroke="${D}" stroke-width="3"/><path d="M4 16 Q20 26 36 16 M20 3 Q12 20 20 37" fill="none" stroke="#fff" stroke-width="3"/>`, 40, 40), .36],
    ballon: [svg(`<path d="M20 46 Q14 60 21 78" fill="none" stroke="#8fa0bd" stroke-width="2"/><ellipse cx="20" cy="22" rx="17" ry="20" fill="#e5484d" stroke="${D}" stroke-width="3"/><path d="M15 47 L20 41 L25 47 Z" fill="#e5484d" stroke="${D}" stroke-width="2"/><path d="M10 18 Q12 9 19 8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`, 40, 80), .4, 2],
    brett: [svg(`<path d="M4 5 Q8 11 16 11 H64 Q72 11 76 5" fill="none" stroke="#a64ddb" stroke-width="6" stroke-linecap="round"/><g class="rad" data-m="20 17"><circle cx="20" cy="17" r="5" fill="${G}" stroke="${D}" stroke-width="2.5"/></g><g class="rad" data-m="60 17"><circle cx="60" cy="17" r="5" fill="${G}" stroke="${D}" stroke-width="2.5"/></g>`, 80, 23), .85, .2875],
    schlitten: [svg(`<path d="M6 34 H66 Q76 34 76 24" fill="none" stroke="#8a5a2b" stroke-width="5" stroke-linecap="round"/><path d="M76 25 Q96 22 112 8" fill="none" stroke="#8fa0bd" stroke-width="2.5"/><path d="M18 34 V22 M54 34 V22 M8 21 H66" stroke="#8a5a2b" stroke-width="5" stroke-linecap="round"/>`, 82, 38), .9, .463],
    geschenk: [svg(`<rect x="5" y="14" width="34" height="27" rx="3" fill="#35a853" stroke="${D}" stroke-width="3"/><path d="M22 14 V41 M5 25 H39" stroke="${G}" stroke-width="5"/><path d="M22 13 Q8 0 8 9 Q10 14 22 13 Q36 14 36 8 Q34 0 22 13" fill="none" stroke="${G}" stroke-width="4"/>`, 44, 44), .4],
    klammer: [svg(`<path d="M4 6 H96 Q100 6 100 10 V24 H22 V44 H100 V56 Q100 60 96 60 H8 Q4 60 4 56 Z" fill="#ffab19" stroke="#cf8b17" stroke-width="3" stroke-linejoin="round"/><circle cx="60" cy="15" r="6.5" fill="#fff"/><path d="M80 10 a6 6 0 1 1 -5 9" fill="none" stroke="#fff" stroke-width="2.5"/>`, 104, 64), .85, .615],
    ei: [svg(`<path d="M15 3 Q27 14 27 25 Q26 36 15 36 Q4 36 3 25 Q3 14 15 3 Z" fill="#7fd1e8" stroke="${D}" stroke-width="2.5"/><path d="M4 22 L9 18 L15 23 L21 18 L26 22" fill="none" stroke="#fff" stroke-width="3"/>`, 30, 38), .22, 1.27],
    schirm: [svg(`<path d="M40 8 V62 Q40 70 47 68" fill="none" stroke="${D}" stroke-width="4" stroke-linecap="round"/><path d="M6 34 Q10 6 40 6 Q70 6 74 34 Q66 27 57 34 Q49 27 40 34 Q31 27 23 34 Q14 27 6 34 Z" fill="#3d7cf5" stroke="${D}" stroke-width="3" stroke-linejoin="round"/>`), .85, 1],
    ufo: [svg(`<path d="M30 40 L12 98 H78 L60 40 Z" fill="#fff36b" opacity=".35" class="strahl"/><path d="M28 26 Q30 6 45 6 Q60 6 62 26 Z" fill="#bff0ff" stroke="${D}" stroke-width="3"/><ellipse cx="45" cy="31" rx="41" ry="12" fill="#a9bbc8" stroke="${D}" stroke-width="3"/><circle cx="20" cy="32" r="3.5" fill="#5fe0a0"/><circle cx="45" cy="36" r="3.5" fill="${G}"/><circle cx="70" cy="32" r="3.5" fill="#ff7a7a"/>`, 90, 100), 1, 1.11],
    blase: ["", .62, .72],
  };

  /* ---- Bühne */
  const steg = document.createElement("div");
  steg.className = "laufsteg"; steg.dir = "ltr";
  steg.innerHTML = '<div class="ls-weg" aria-hidden="true"></div><button type="button" class="ls-knopf"></button>';
  leiste.before(steg);
  const weg = steg.firstChild, knopf = steg.lastChild;
  let B = 0, H = 0; const messen = () => { B = weg.clientWidth; H = weg.clientHeight * .93; }; messen();
  window.addEventListener("resize", messen);

  class Figur {                                           // Position x = Mitte in Pixeln, y = Höhe über der Leiste
    constructor(art, bild, gross, hoch = 1) {
      Object.assign(this, { art, g: gross, hoch, x: -999, y: 0, dir: 1, dreh: 0, kopf: 0, arm: 0, arm2: 0, phase: 0, gang: 0, rad: 0, sx: 1 });
      this.el = document.createElement("div"); this.el.className = "ls-figur ls-" + art; this.el.innerHTML = `<div>${bild}</div>`; this.innen = this.el.firstChild;
      weg.append(this.el);
      this.teile = [...this.el.querySelectorAll("[data-m]")].map((e) => [e, e.getAttribute("class"), e.dataset.m]);
      this.setz();
    }
    get b() { return this.g * H; }
    setz() {
      const b = this.b, h = b * this.hoch, fuss = this.lebt ? h * .055 : 0;
      this.el.style.width = b + "px"; this.el.style.height = h + "px";
      this.el.style.transform = `translate(${(this.x - b / 2).toFixed(1)}px, ${(-this.y + fuss).toFixed(1)}px)`;
      this.innen.style.transform = `rotate(${this.dreh.toFixed(1)}deg) scaleX(${this.dir * this.sx})`;
      const s = Math.sin(this.phase) * this.gang, a = this.haelt ? 0 : s * 26;
      for (const [e, k, m] of this.teile) {
        const w = k === "rad" ? this.rad : k === "bein" ? -s * 30 : k === "bein2" ? s * 30 : k === "arm" ? this.arm + (this.art === "bot" ? a : 0) : k === "arm2" ? this.arm2 - a : this.kopf;
        e.setAttribute("transform", `rotate(${w.toFixed(1)} ${m})`);
      }
      return this;
    }
    froh(an = true) { if (this.still) return this; this.el.classList.toggle("ist-froh", an); return this; }
    weg() { this.el.remove(); }
  }
  const neu = (art) => {
    const f = art === "robo" ? new Figur("robo", robo(), .8) : art === "bot" ? new Figur("bot", bot(), 1) : new Figur("pinguin", pinguin(), .55);
    f.lebt = true; f.still = art === "bot" && gross(); return f;
  };
  const ding = (n) => new Figur("ding", DING[n][0], DING[n][1], DING[n][2] || 1);

  /* ---- Uhr: steht still, wenn angehalten oder nicht sichtbar. Alle Wege und Pausen hängen an ihr */
  const jobs = new Set(); let laeuft = false, zuletzt = 0;
  function bild(jetzt) {
    if (!laeuft) return;
    const dt = Math.max(0, Math.min(80, jetzt - zuletzt)); zuletzt = jetzt;
    for (const j of [...jobs]) j(dt);
    requestAnimationFrame(bild);
  }
  const job = (f) => new Promise((r) => { const j = (dt) => { if (f(dt)) { jobs.delete(j); r(); } }; jobs.add(j); });
  const warte = (ms) => { let t = 0; return job((dt) => (t += dt) >= ms); };
  const verlauf = (ms, f) => { let t = 0; return job((dt) => { t = Math.min(ms, t + dt); f(t / ms); return t >= ms; }); };
  const sanft = (t) => t * t * (3 - 2 * t);

  /* ---- Bewegungen */
  const V = () => Math.max(46, H * .95, B / 9.5);                  // Pixel je Sekunde
  function geh(f, x, tempo = 1, mit = null, blick = true) {
    if (blick && x !== f.x) f.dir = x > f.x ? 1 : -1;
    return job((dt) => {
      const d = Math.min(Math.abs(x - f.x), V() * tempo * dt / 1000), r = x > f.x ? 1 : -1;
      f.x += d * r; f.rad += d / (f.b * .09) * 57 * r * f.dir; f.phase += d / (f.b * .085); f.gang = Math.min(1, f.gang + dt / 150);
      if (f.art === "robo") f.kopf = Math.sin(f.phase * .5) * 1.6;
      if (f.art === "pinguin") f.dreh = Math.sin(f.phase * .8) * 8;
      const da = Math.abs(x - f.x) < .5; if (da) { f.gang = 0; if (f.art === "pinguin") f.dreh = 0; }
      if (mit) mit(f); f.setz(); return da;
    });
  }
  const huepf = (f, h = .35, ms = 460) => { const y = f.y; return verlauf(ms, (t) => { f.y = y + Math.sin(Math.PI * t) * h * H; f.setz(); }); };
  const dreh = (f, was, ziel, ms = 260) => { const a = f[was]; return verlauf(ms, (t) => { f[was] = a + (ziel - a) * sanft(t); f.setz(); }); };
  async function kinn(f) { await dreh(f, "kopf", -13, 180); await warte(420); await dreh(f, "kopf", 0, 220); }     // cooler Gruß
  async function wink(f, mal = 3) {
    if (f.still) return kinn(f);
    if (gross()) mal = 1;
    const o = f.art === "robo" ? -62 : f.art === "bot" ? -135 : 70, w = 22;
    f.froh(); await dreh(f, "arm", o); for (let i = 0; i < mal; i++) { await dreh(f, "arm", o - w, 150); await dreh(f, "arm", o + w, 150); }
    await dreh(f, "arm", 0); f.froh(false);
  }
  async function blase(f, zeichen, ms = 1200) {           // Sprechblase mit Zahl oder Zeichen, nie mit Wörtern
    const d = ding("blase"); d.innen.innerHTML = svg(`<rect x="3" y="3" width="56" height="42" rx="13" fill="#fff" stroke="${D}" stroke-width="3"/><path d="M24 44 L28 60 L38 44" fill="#fff" stroke="${D}" stroke-width="3" stroke-linejoin="round"/><path d="M25 43 H37" stroke="#fff" stroke-width="5"/><text x="31" y="35" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="30" fill="${D}">${zeichen}</text>`, 62, 62);
    d.g = .42; d.hoch = 1; d.x = f.x + f.b * .1 * f.dir; d.y = f.b * .9 + f.y; d.setz(); await warte(ms); d.weg();
  }
  const aussen = (f) => f.b * .7 + 4, seite = () => Math.random() < .5;
  const start = (f, links) => { f.x = links ? -aussen(f) : B + aussen(f); f.dir = links ? 1 : -1; f.setz(); return f; };
  const raus = (f, rechts, tempo, mit) => geh(f, rechts ? B + aussen(f) : -aussen(f), tempo, mit);
  const mitte = () => B * zufall(.35, .6);

  const TRAG = () => HUT[zeit.hut] && !gross() ? 1.08 : .88;                 // Last auf dem Kopf: über Hut oder Mütze
  const LIEGT = -.09;                                      // Höhe (mal H), wenn der Bot auf dem Rücken liegt
  const auf = (f) => { const w = f.dreh, y = f.y, ziel = Math.round(w / 360) * 360; return verlauf(520, (t) => { f.dreh = w + (ziel - w) * sanft(t); f.y = y * (1 - sanft(t)); f.setz(); }).then(() => { f.dreh = 0; f.setz(); }); };
  /* ---- Auftritte */
  const AUFTRITTE = {
    async robo() { const l = seite(), r = start(neu("robo"), l); await geh(r, mitte()); await wink(r); await raus(r, l); },
    async bot() { const l = seite(), b = start(neu("bot"), l); await geh(b, mitte()); await wink(b); await raus(b, l); },
    async treffen() {                                     // beide kommen sich entgegen, klatschen ab, gehen weiter
      const r = start(neu("robo"), true), b = start(neu("bot"), false), m = B * .5;
      await Promise.all([geh(r, m - H * .5), geh(b, m + H * .52)]); r.froh(); b.froh();
      await Promise.all([dreh(r, "arm", -50), dreh(b, "arm", -110)]); await Promise.all([huepf(r, .22), huepf(b, .22)]); await warte(350);
      await Promise.all([dreh(r, "arm", 0), dreh(b, "arm", 0)]); r.froh(false); b.froh(false);
      await Promise.all([raus(r, true), raus(b, false)]);
    },
    async ball() {                                        // Robo jagt den Ball, der Bot schießt ihn zurück
      const r = start(neu("robo"), true), k = ding("ball"); k.x = -k.b; let t = 0;
      const rollt = (ziel, tempo) => { const ab = k.x; return geh(k, ziel, tempo, () => { t += .16; k.y = Math.abs(Math.sin(t * .55)) * H * .28; k.dreh = (k.x - ab) * 3; }, false); };
      const b = start(neu("bot"), false), stop = B * .7;
      await Promise.all([rollt(stop - H * .55, 1.7), warte(500).then(() => geh(r, B * .32, 1.2)), geh(b, stop, .9)]); k.y = 0; k.setz();
      await dreh(b, "kopf", 8, 200); b.gang = 1; b.phase = 1.57; b.setz(); await warte(160); r.dir = -1; r.setz();
      await Promise.all([rollt(-k.b, 2.3), raus(r, false, 1.8), dreh(b, "kopf", 0).then(() => { b.gang = 0; b.setz(); return wink(b, 2); })]); await raus(b, true);
    },
    async brett() {                                       // der Bot auf dem Rollbrett, Robo schaut ihm nach
      const r = start(neu("robo"), false), k = ding("brett"), b = start(neu("bot"), true); b.y = k.b * k.hoch * .8; b.arm = -80; b.arm2 = 80;
      await geh(r, B * .62); b.froh();
      await Promise.all([job((dt) => { const d = V() * 2.4 * dt / 1000; k.x = b.x += d; k.rad += d * 6; b.kopf = Math.sin(b.x / 30) * 4; b.setz(); k.setz(); return b.x > B + b.b; }), warte(900).then(() => { r.dir = -1; r.setz(); return job(() => b.x > r.x); }).then(() => { r.dir = 1; return huepf(r, .2, 300); })]);
      await blase(r, "!", 800); await raus(r, true, 1.6);
    },
    async klammer() {                                     // der Bot trägt einen Schleifen-Block über dem Kopf
      const l = seite(), b = start(neu("bot"), l), k = ding("klammer"); b.arm = -128; b.arm2 = -232;
      const trag = () => { k.x = b.x; k.y = b.b * TRAG() + Math.sin(b.phase * 2) * 1.2; k.dreh = Math.sin(b.phase) * 2.5; k.setz(); };
      await geh(b, mitte(), .7, trag); b.froh(); await blaseStill(b, k); b.froh(false); await raus(b, l, .7, trag);
    },
    async dreimal() {                                     // Robo macht genau dreimal, der Bot fragt nach
      const r = start(neu("robo"), true), b = start(neu("bot"), false), m = B * .5; await Promise.all([geh(r, m - H * .7), geh(b, m + H * .7)]);
      await blase(b, "3 ×", 1100); for (let i = 0; i < 3; i++) { await huepf(r, .3, 380); await warte(90); } await blase(r, "✓", 900);
      await blase(b, "?", 900); await Promise.all([wink(r, 2), wink(b, 2)]); await Promise.all([raus(r, true), raus(b, false)]);
    },
    async ballon() {                                      // der Pinguin schwebt am Ballon vorbei, der Bot springt hinterher
      const p = neu("pinguin"), k = ding("ballon"), b = start(neu("bot"), true); p.x = -p.b; p.arm = 95; let t = 0;
      const flug = job((dt) => { t += dt; p.x += V() * .8 * dt / 1000; p.y = H * (.3 + Math.sin(t / 700) * .07); p.dreh = Math.sin(t / 500) * 6; k.x = p.x - p.b * .2; k.y = p.y + p.b * .55; k.dreh = p.dreh * .5; p.setz(); k.setz(); return p.x > B + p.b; });
      await warte(1500); await geh(b, B * .4, 1.1); b.froh(); await huepf(b, .3); await huepf(b, .4); b.froh(false); await wink(b, 2); await flug; await raus(b, true, 1.3);
    },
    async stift() {                                       // Robo zieht eine bunte Linie hinter sich her
      const r = start(neu("robo"), true), z = document.createElement("div"); z.className = "ls-strich"; weg.prepend(z); r.froh();
      const mal = () => { z.style.width = Math.max(0, r.x) + "px"; }; await raus(r, true, 1.1, mal); await verlauf(900, (t) => { z.style.opacity = 1 - t; }); z.remove();
    },
    async schlitten() {                                   // Winter: Robo zieht den Pinguin
      const r = start(neu("robo"), true), s = ding("schlitten"), p = neu("pinguin"), g = zeit.name === "weihnachten" ? ding("geschenk") : null; p.arm = 40;
      const zieh = () => { s.x = r.x - H * 1.05; p.x = s.x + H * .12; p.y = s.b * s.hoch * .45; p.dreh = Math.sin(r.phase * .5) * 3; if (g) { g.x = s.x - H * .27; g.y = p.y; g.setz(); } s.setz(); p.setz(); };
      await geh(r, B * .55, .8, zieh); r.froh(); await huepf(r, .12, 300); await wink(p, 2); r.froh(false); await geh(r, B + H * 2, .8, zieh);
    },
    async eier() {                                        // Ostern: der Bot verliert Eier, der Pinguin sammelt sie ein
      const b = start(neu("bot"), true), p = start(neu("pinguin"), true), liegt = []; let naechstes = B * .25;
      const lauf = raus(b, true, .9, () => { if (b.x > naechstes && naechstes < B * .85) { const e = ding("ei"); e.x = b.x - H * .3; e.dreh = zufall(-14, 14); e.setz(); liegt.push(e); naechstes += B * .2; } });
      await warte(1800); await raus(p, true, .8, () => { for (const e of liegt) if (p.x > e.x - 6) e.el.style.visibility = "hidden"; }); await lauf;
    },
    async schirm() {                                      // Herbst: ein Windstoß nimmt den Schirm mit
      const b = start(neu("bot"), true), s = ding("schirm"); b.arm = -110; const halt = () => { s.x = b.x + H * .27; s.y = H * .34; s.setz(); };
      await geh(b, B * .45, .8, halt); await dreh(s, "dreh", -12, 200); await dreh(s, "dreh", 14, 200);
      const flug = verlauf(2200, (t) => { s.x = b.x + H * .27 + t * (B * .55 + H); s.y = H * (.34 + t * .5); s.dreh = 14 + t * 380; s.setz(); }); await dreh(b, "arm", -60, 300); await blase(b, "!", 700); await raus(b, true, 2.2); await flug;
    },
  };
  /* ---- nur Klasse 8 und 9: Pannen, und keiner verliert ein Wort darüber */
  const PANNEN = {
    async brettpanne() {                                  // der Bot fällt vom Rollbrett, Robo kommt darauf zurück
      const k = ding("brett"), b = start(neu("bot"), true), oben = k.b * k.hoch * .8; b.y = oben; b.arm2 = 30; b.arm = -30;
      await job((dt) => { const d = V() * 2.2 * dt / 1000; k.x = b.x += d; k.rad += d * 6; b.setz(); k.setz(); return b.x > B * .46; });
      const fort = geh(k, B + k.b, 3, (f) => { f.rad += 12; }, false), x = b.x;
      await verlauf(560, (t) => { b.x = x + t * H * .3; b.dreh = -90 * sanft(Math.min(1, t * 1.15)); b.y = oben + (LIEGT * H - oben) * t + Math.sin(Math.PI * t) * H * .3; b.setz(); });
      b.arm = b.arm2 = 0; b.setz(); await Promise.all([fort, warte(1300)]); await auf(b); await warte(500);
      const r = start(neu("robo"), false); r.y = oben; r.froh(); r.arm = -40;
      const fahrt = job((dt) => { const d = V() * 1.7 * dt / 1000; k.x = r.x -= d; k.rad -= d * 6; r.setz(); k.setz(); return r.x < -r.b; });
      await job(() => r.x < b.x); b.dir = -1; b.setz(); await blase(b, "…", 1300); await fahrt; b.dir = 1; b.setz(); await raus(b, true);
    },
    async klammerpanne() {                                // der Block rutscht hinten herunter, der Bot merkt nichts – bis Robo ihn damit abholt
      const b = start(neu("bot"), true), k = ding("klammer"); b.arm = -128; b.arm2 = -232; b.haelt = true;
      await geh(b, B * .36, .8, () => { k.x = b.x; k.y = b.b * TRAG() + Math.sin(b.phase * 2) * 1.2; k.dreh = -Math.max(0, b.x / B - .2) * 60; k.setz(); });
      const lauf = geh(b, B * .74, .8), x = k.x, y = k.y, schief = k.dreh;
      await verlauf(620, (t) => { k.x = x - t * H * .5; k.y = y * (1 - t * t); k.dreh = schief * (1 - t); k.setz(); }); await verlauf(220, (t) => { k.y = Math.sin(Math.PI * t) * H * .08; k.setz(); });
      await lauf; await warte(500); await dreh(b, "kopf", -16, 250); await blase(b, "?", 1000);
      const r = start(neu("robo"), true); await Promise.all([geh(r, k.x - H * .78, 1.5), dreh(b, "kopf", 0), dreh(b, "arm", 0), dreh(b, "arm2", 0)]); r.froh();
      const schieb = () => { k.x = r.x + H * .78; k.setz(); }; await geh(r, b.x - H * 1.36, 1.7, schieb);
      const bx = b.x, rx = r.x; let t = 0;                  // der Block nimmt ihn mit
      await raus(r, true, 1.5, () => { schieb(); t = Math.min(1, t + .045); b.dreh = -90 * sanft(t); b.y = (.52 + LIEGT) * H * t + Math.sin(Math.PI * t) * H * .15; b.x = bx + (r.x - rx) + (k.x - (r.x - rx) - bx + H * .02) * t; b.setz(); });
    },
    async schlittenpanne() {                              // Winter: der Pinguin fällt herunter, Robo zieht weiter
      const r = start(neu("robo"), true), s = ding("schlitten"), p = neu("pinguin"); let drauf = true;
      const zieh = () => { s.x = r.x - H * 1.05; s.setz(); if (drauf) { p.x = s.x + H * .12; p.y = s.b * s.hoch * .45; p.dreh = Math.sin(r.phase * .5) * 3; p.setz(); } };
      const lauf = geh(r, B + H * 2, .85, zieh); await job(() => p.x > B * .4); drauf = false; const x = p.x, y = p.y;
      await verlauf(520, (t) => { p.x = x - t * H * .2; p.dreh = -90 * t; p.y = y * (1 - t) + Math.sin(Math.PI * t) * H * .25 - t * H * .05; p.setz(); });
      await warte(1500); await auf(p); await blase(p, "…", 1300); await lauf; await raus(p, true, .8);
    },
  };
  async function blaseStill(b, k) { await warte(300); for (let i = 0; i < 2; i++) await verlauf(300, (t) => { b.y = Math.sin(Math.PI * t) * H * .1; k.y = b.b * TRAG() + b.y * 1.6; b.setz(); k.setz(); }); await warte(300); }
  /* ---- Überraschungen: selten */
  const SELTEN = {
    async ufo() {                                         // ein Ufo holt den Pinguin ab und bringt ihn zurück
      const p = start(neu("pinguin"), true), u = ding("ufo"), strahl = u.el.querySelector(".strahl"); strahl.style.display = "none"; u.x = B + u.b; u.y = H * .45; u.setz();
      await geh(p, B * .45, .9); await geh(u, p.x, 1.8, null, false); strahl.style.display = ""; await warte(400);
      await verlauf(1300, (t) => { p.y = t * H * .75; p.dreh = t * 25; p.sx = 1 - t * .8; p.setz(); }); p.el.style.visibility = "hidden"; await warte(500); await geh(u, B * .7, 1.6, null, false); p.x = u.x; p.el.style.visibility = "";
      await verlauf(1100, (t) => { p.y = (1 - t) * H * .75; p.dreh = 25 * (1 - t); p.sx = .2 + t * .8; p.setz(); }); strahl.style.display = "none"; await Promise.all([geh(u, -u.b, 2.6, null, false), blase(p, "?", 1500)]); await raus(p, true, 1.2);
    },
    async parade() {                                      // wiederhole 5 mal: viele kleine Robos, der letzte zu spät
      const l = ["#ff8c42", "#5fb3ff", "#6fcf7a", "#d98cff", "#ffd23f"].map((c) => { const f = new Figur("robo", robo(c), .52); f.lebt = true; f.x = -60; return f; });
      await Promise.all(l.map((f, i) => warte(i * 780 + (i === 4 ? 1500 : 0)).then(() => raus(f, true, i === 4 ? 1.3 : 1))));
    },
    async riese() {                                       // der Bot schaut riesengroß hinter der Leiste hervor
      const r = start(neu("robo"), true), b = neu("bot"); b.g = 1.9; b.x = B * .62; b.y = -b.b; b.dir = -1; b.setz(); await geh(r, B * .4);
      const hoch = (a, z, ms) => verlauf(ms, (t) => { b.y = (a + (z - a) * sanft(t)) * b.b; b.setz(); }); await hoch(-1.05, -.52, 900); await warte(500); r.dir = 1; await huepf(r, .4, 420); await blase(r, "!", 700); b.froh(); await warte(700); await hoch(-.52, -1.05, 600); await raus(r, false, 2);
    },
    async salto() {                                       // der Bot schlägt einen Salto über Robo
      const r = start(neu("robo"), true), b = start(neu("bot"), false); await geh(r, B * .45); await geh(b, r.x + H * 1.1, 1.8); const a = b.x, z = r.x - H * 1.1, ende = gross() ? -270 : -360; b.froh();     // bei den Großen geht die Landung schief
      await verlauf(1000, (t) => { b.x = a + (z - a) * t; b.y = Math.sin(Math.PI * t) * H + (ende > -360 ? t * LIEGT * H : 0); b.dreh = ende * sanft(t); b.setz(); }); if (ende > -360) { r.dir = -1; r.setz(); await warte(1200); await auf(b); await warte(300); } b.dreh = 0; b.dir = 1; b.setz(); r.dir = -1; r.froh(); r.setz(); await Promise.all([huepf(r, .25), wink(b, 2)]); await Promise.all([raus(r, true), raus(b, false)]);
    },
    async zurueck() {                                     // Robo hat etwas vergessen: rückwärts hinaus, mit Hut-Stapel wieder herein
      const r = start(neu("robo"), true); await geh(r, B * .5, 1.3); await blase(r, "?", 900); await geh(r, -aussen(r), 1.6, null, false); await warte(700);
      const k = ding("geschenk"), b = start(neu("bot"), false); r.dir = 1; r.arm = -8; const trag = () => { k.x = r.x + H * .46; k.y = H * .3; k.setz(); }; await Promise.all([geh(r, B * .42, 1.2, trag), geh(b, B * .42 + H * 1.05)]);
      b.arm = -75; b.froh(); r.froh(); b.setz(); await warte(700); r.arm = 0; r.setz(); await Promise.all([raus(b, true, 1, () => { k.x = b.x + H * .4 * b.dir; k.y = H * .3; k.setz(); }), wink(r, 3)]); await raus(r, false);
    },
  };

  /* ---- Wetter: ein paar Flocken, Blätter oder Konfetti */
  if (zeit.faellt && !ruhig) {
    const w = document.createElement("div"); w.className = "ls-wetter ls-" + zeit.faellt; w.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 12; i++) { const e = document.createElement("i"); e.style.cssText = `left:${zufall(1, 98)}%;animation-duration:${zufall(5, 9)}s;animation-delay:${-zufall(0, 9)}s;--c:${eins(["#e5484d", G, "#35a853", "#3d7cf5", "#a64ddb"])};--w:${zufall(-20, 20)}px`; w.append(e); }
    weg.prepend(w);
  }

  /* ---- Ablauf */
  const NORMAL = Object.keys(AUFTRITTE).filter((n) => !["schlitten", "eier", "schirm"].includes(n)).concat(zeit.dabei || [], zeit.dabei || []);
  const GROSS = ["brett", "ball", "dreimal", "ballon", "stift", "brettpanne", "klammerpanne"].concat((zeit.dabei || []).map((n) => n === "schlitten" ? "schlittenpanne" : n));
  const ALLE = { ...AUFTRITTE, ...PANNEN, ...SELTEN };
  let nr = 0, stapel = [], letzteSelten = "";
  function naechster() {
    const nur = frage.get("auftritt"); if (nur && ALLE[nur]) return ALLE[nur];
    nr++;
    if (Math.random() < (nr === 1 ? .08 : nr < 4 ? .12 : .3)) { letzteSelten = eins(Object.keys(SELTEN).filter((n) => n !== letzteSelten)); return SELTEN[letzteSelten]; }
    if (!stapel.length) stapel = [...new Set(gross() ? GROSS : NORMAL)].sort(() => Math.random() - .5);
    return ALLE[stapel.pop()];
  }
  const leeren = () => weg.querySelectorAll(".ls-figur, .ls-strich").forEach((e) => e.remove());
  function beiWechsel(f) {                                // ruft f, wenn zwischen 5–7 und 8/9 gewechselt wird
    let war = gross(); const m = new MutationObserver(() => { if (gross() !== war) { war = !war; f(); } });
    reiter.forEach((t) => m.observe(t, { attributes: true, attributeFilter: ["aria-selected"] }));
  }
  async function programm() {
    await warte(gross() && !frage.has("eilig") ? 6000 : 900);                                   // Klasse 8 und 9: erst in Ruhe die Lektion suchen
    for (;;) {
      messen(); if (B > 200) await naechster()();
      leeren();
      await warte(frage.has("eilig") ? 300 : nr < 8 ? (gross() ? zufall(4000, 9000) : zufall(2500, 6000)) : zufall(9000, 22000));   // nach acht Auftritten wird es ruhiger
    }
  }
  weg.addEventListener("click", (e) => { const f = e.target.closest(".ls-robo, .ls-bot, .ls-pinguin"); if (f && !f.classList.contains("ls-huepft")) { f.classList.add("ls-huepft"); setTimeout(() => f.classList.remove("ls-huepft"), 600); } });

  let aus = !!S && S.get("scratch-laufsteg") === "aus", sichtbar = true, bereit = false;        // bereit: Wörterbuch ist geladen
  function stell() {
    const an = !aus && sichtbar && !ruhig;
    steg.classList.toggle("ls-steht", !an);
    if (an && !laeuft) { laeuft = true; zuletzt = performance.now(); requestAnimationFrame(bild); } else if (!an) laeuft = false;
    knopf.textContent = aus ? "▶" : "⏸"; const t = bereit ? (aus ? T("Figuren laufen lassen") : T("Figuren anhalten")) : aus ? "Figuren laufen lassen" : "Figuren anhalten"; knopf.setAttribute("aria-label", t); knopf.title = t;
  }
  if (ruhig) {                                            // „weniger Bewegung“: ein Standbild
    knopf.hidden = true; const steh = () => { leeren(); messen(); const r = neu("robo"), b = neu("bot"); r.x = B * .5 - H * .45; b.x = B * .5 + H * .45; b.dir = -1; r.froh().setz(); b.froh().setz(); }; steh(); window.addEventListener("resize", steh); beiWechsel(steh);
    return;
  }
  knopf.addEventListener("click", () => { bereit = true; aus = !aus; if (S) S.set("scratch-laufsteg", aus ? "aus" : "an"); stell(); });
  document.addEventListener("i18n-ready", () => { bereit = true; stell(); });
  if (window.IntersectionObserver) new IntersectionObserver((e) => { sichtbar = e[e.length - 1].isIntersecting; stell(); }).observe(steg);
  beiWechsel(() => { jobs.clear(); leeren(); stapel = []; programm(); });       // laufender Auftritt bricht ab, der neue beginnt
  stell(); programm();
})();

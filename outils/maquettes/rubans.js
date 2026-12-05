// L'image d'un sujet : un ruban par post. Ils partent séparés et finissent réunis, comme les explications dans la fiche.
import { FAMILLES } from "./commun.js";

const TEINTES = [[262, 300], [8, 62], [172, 232], [66, 108], [312, 366], [206, 168]]; // une paire par famille
export const teintes = (s) => TEINTES[FAMILLES.indexOf(s.famille) % TEINTES.length];
/** Le fond sombre ou clair qui va avec les rubans du sujet. */
export const fondSujet = (s, clair = false) => clair ? `oklch(0.95 0.022 ${teintes(s)[0]})` : `oklch(0.19 0.035 ${teintes(s)[0]})`;

const lisse = (t) => { const x = Math.max(0, Math.min(1, t)); return x * x * x * (x * (6 * x - 15) + 10); };
const tirage = (mot) => { let g = [...mot].reduce((t, c) => (t * 31 + c.charCodeAt(0)) % 2147483647, 7); return () => (g = (g * 16807) % 2147483647) / 2147483647; };

/** axe "x" : de gauche à droite ; "y" : de haut en bas. allumer(i) éclaire le ruban d'un seul post. */
export function rubans(s, { axe = "x", clair = false, brins = 22, centre = 0.5, noeud = 0.74, force = 1 } = {}) {
  const toile = document.createElement("canvas"), n = s.sources.length, [h1, h2] = teintes(s);
  toile.className = "rubans";
  toile.setAttribute("aria-hidden", "true");
  let seul = null;
  const dessiner = () => {
    const L = toile.clientWidth, H = toile.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (!L || !H) return;
    toile.width = L * dpr; toile.height = H * dpr;
    const g = toile.getContext("2d"), long = axe === "y" ? H : L, large = axe === "y" ? L : H, hasard = tirage(s.id);
    if (axe === "y") g.setTransform(0, dpr, dpr, 0, 0, 0); else g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.globalCompositeOperation = clair ? "multiply" : "lighter";
    g.lineWidth = Math.max(0.7, large / 620);
    const formes = s.sources.map((_, i) => ({ y: ((i + 0.5) / n) * 1.16 - 0.08, p: hasard() * 6.3, q: hasard() * 6.3, f: 1.6 + hasard() * 1.8, a: 0.05 + hasard() * 0.07 }));
    s.sources.forEach((x, i) => {
      const jumeau = x.meme ? s.sources.findIndex((y) => y.code === x.meme) : -1, f = formes[jumeau >= 0 ? jumeau : i];
      const teinte = h1 + ((h2 - h1) * (n > 1 ? i / (n - 1) : 0.5)), eteint = seul !== null && seul !== i;
      const alpha = (clair ? 0.34 : 0.3) * force * (eteint ? 0.16 : seul === i ? 1.9 : 1);
      const encre = g.createLinearGradient(0, 0, long, 0), c = (l, k, a) => `oklch(${l} ${k} ${teinte} / ${Math.min(1, a)})`;
      if (clair) { encre.addColorStop(0, c(0.84, 0.1, alpha * 0.6)); encre.addColorStop(0.45, c(0.74, 0.17, alpha)); encre.addColorStop(1, c(0.66, 0.18, alpha * 0.5)); }
      else { encre.addColorStop(0, c(0.5, 0.13, alpha * 0.55)); encre.addColorStop(0.5, c(0.66, 0.16, alpha)); encre.addColorStop(1, c(0.82, 0.08, alpha * 0.72)); }
      g.strokeStyle = encre;
      const epais = Math.min(0.2, 0.62 / n) * large * (jumeau >= 0 ? 0.6 : 1);
      for (let k = 0; k < brins; k++) {
        const u = k / (brins - 1) - 0.5;
        g.beginPath();
        for (let pas = 0; pas <= 90; pas++) {
          const t = pas / 90, m = lisse((t - 0.06) / noeud), onde = Math.sin(t * f.f * 3.1 + f.p) * f.a;
          const torsion = Math.sin(t * (2.2 + f.f) + f.q + u * 0.9);
          const y = large * ((f.y + onde) * (1 - m) + (centre + Math.sin(t * 5 + i * 0.5) * 0.022) * m) + u * epais * torsion * (1 - 0.62 * m);
          pas ? g.lineTo(t * long, y) : g.moveTo(0, y);
        }
        g.stroke();
      }
    });
  };
  new ResizeObserver(dessiner).observe(toile);
  toile.allumer = (i) => { if (i !== seul) { seul = i; dessiner(); } };
  return toile;
}

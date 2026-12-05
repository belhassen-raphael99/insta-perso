import { CATS, FAMILLES, MOMENTS, adresse, apercu, bib, boutonCopier, calme, catsDe, comptes, doubles, h, jour, lienPost, motAMot, pluriel, post, recette, recettes, sujet, surNavigation } from "./commun.js";
import { plat } from "./plats.js";

const vue = document.getElementById("vue");
const fil = h("nav.fil", { "aria-label": "Où je suis" }), scene = h("div.scene");
vue.append(fil, scene);

const C_IA = ["#2349c9", "#5a3ec2", "#0c7489", "#1a6aa8", "#8437a8", "#34507c"];
const C_PLAT = { salade: "#4d9a45", poisson: "#f08a68", viande: "#7a2d1b", poulet: "#e79a24", legume: "#f2c83f", pain: "#c67b33", sauce: "#b8322a", sucre: "#8d2b5b", menu: "#b9c8d8" };
const encreSur = (hex) => {
  const [r, v, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * v + 0.0722 * b > 0.24 ? "#141a26" : "#ffffff";
};

/* ---------- Découpage : des blocs de surface proportionnelle, aussi carrés que possible ---------- */
function decouper(items, x, y, L, H) {
  const total = items.reduce((t, i) => t + i.n, 0), res = [];
  let reste = [...items].sort((a, b) => b.n - a.n).map((i) => ({ ...i, aire: (i.n / total) * L * H }));
  const pire = (rang, cote) => { const s = rang.reduce((t, i) => t + i.aire, 0); return Math.max(...rang.map((i) => Math.max((cote * cote * i.aire) / (s * s), (s * s) / (cote * cote * i.aire)))); };
  while (reste.length) {
    const cote = Math.min(L, H);
    let k = 1;
    while (k < reste.length && pire(reste.slice(0, k + 1), cote) <= pire(reste.slice(0, k), cote)) k++;
    const rang = reste.slice(0, k), ep = rang.reduce((t, i) => t + i.aire, 0) / cote;
    let d = 0;
    for (const i of rang) {
      const long = i.aire / ep;
      res.push(L >= H ? { ...i, x, y: y + d, L: ep, H: long } : { ...i, x: x + d, y, L: long, H: ep });
      d += long;
    }
    if (L >= H) { x += ep; L -= ep; } else { y += ep; H -= ep; }
    reste = reste.slice(k);
  }
  return res;
}

let depart = null; // le bloc touché, pour que l'écran suivant sorte de lui
const corps = (r) => Math.max(13, Math.min(46, Math.sqrt(r.L * r.H) * 0.125, r.L * 0.135));
/** Hauteur prise par le titre ; sert à ne jamais couper la ligne du dessous. */
const hautTitre = (nom, r) => Math.ceil((nom.length * corps(r) * 0.56) / (r.L - 18)) * corps(r) * 1.06 + 16;
const bloc = (r, couleur, vers, ...dedans) => {
  const el = h("a.bloc", { href: vers, vars: { left: `${r.x}px`, top: `${r.y}px`, width: `${r.L}px`, height: `${r.H}px`, "--c": couleur, "--e": encreSur(couleur), "--corps": `${corps(r).toFixed(1)}px` },
    onclick: () => { depart = el.getBoundingClientRect(); } }, dedans);
  return el;
};
const points = (n, creux = 0) => h("span.points", { "aria-hidden": "true" }, Array.from({ length: n }, (_, i) => h(i >= n - creux ? "i.creux" : "i")));

const blocSujet = (s) => (r) => bloc(r, C_IA[FAMILLES.indexOf(s.famille)], adresse("ia", s.id), h("strong", {}, s.nom),
  r.L * r.H > 26000 && r.H > 128 && h("span", {}, s.ligne),
  r.H > hautTitre(s.nom, r) + 26 && h("small", {}, points(s.sources.length, s.sources.filter((x) => x.meme).length), r.L > 150 && pluriel(s.sources.length, "post")));
const blocPlat = (m, c, n) => (r) => {
  // Trop petit pour un mot lisible : le plat seul, et le nom au survol.
  const nombre = pluriel(n, c === "menu" ? "menu" : "recette"), titre = hautTitre(CATS[c], r), muet = r.L < 84 || r.H < titre;
  const b = bloc(r, C_PLAT[c], adresse("cuisine", m, c), !muet && [h("strong", {}, CATS[c]), r.H > titre + 20 && h("small", {}, nombre)]);
  b.title = `${CATS[c]}, ${nombre}`;
  if (muet) b.setAttribute("aria-label", b.title);
  const d = plat(c), t = muet ? Math.min(r.L, r.H) * 0.86 : Math.min(r.L * 0.78, (r.H - titre - 18) * 1.06);
  if (t > 34) { d.style.width = `${t}px`; b.append(d); }
  b.classList.toggle("muet", muet);
  return b;
};

/** Une zone du plan : un titre cliquable, puis ses blocs. */
function zone(r, nom, vers, items) {
  const haut = 27, els = [h("a.zone", { href: vers, vars: { left: `${r.x}px`, top: `${r.y}px`, width: `${r.L}px`, height: `${haut}px` }, onclick: () => { depart = { left: r.x, top: r.y + 50, width: r.L, height: r.H }; } }, nom)];
  for (const b of decouper(items, r.x, r.y + haut, r.L, Math.max(40, r.H - haut))) els.push(b.faire(b));
  return els;
}
const sujets = (f) => bib.sujets.filter((s) => s.famille === f).map((s) => ({ n: s.sources.length, faire: blocSujet(s) }));
const plats = (m) => catsDe(m).map(([c, n]) => ({ n, faire: blocPlat(m, c, n) }));
const somme = (l) => l.reduce((t, i) => t + i.n, 0);

/* ---------- Les écrans ---------- */
const ECRANS = {
  carte(L, H) {
    const etroit = L < 800, M = h("div.plan"), bas = 34;
    const rangs = new Set([...bib.recettes.map((r) => r.code), ...bib.sujets.flatMap((s) => s.sources.map((x) => x.code))]).size;
    const ia = etroit ? { x: 0, y: 0, L, H: 960 } : { x: 0, y: 0, L: L * 0.52 - 5, H: H - bas };
    const cu = etroit ? { x: 0, y: 972, L, H: 1100 } : { x: L * 0.52 + 5, y: 0, L: L * 0.48 - 5, H: H - bas };
    for (const r of decouper(FAMILLES.map((f) => ({ f, n: somme(sujets(f)) })), ia.x, ia.y, ia.L, ia.H)) M.append(...zone(r, r.f, adresse("famille", String(FAMILLES.indexOf(r.f))), sujets(r.f)));
    for (const r of decouper(Object.keys(MOMENTS).map((m) => ({ m, n: somme(plats(m)) })), cu.x, cu.y, cu.L, cu.H)) M.append(...zone(r, MOMENTS[r.m], adresse("cuisine", r.m), plats(r.m)));
    const fin = etroit ? cu.y + cu.H : H - bas;
    M.append(h("p.reste", { vars: { top: `${fin + 7}px` } }, `De chaque côté, plus un bloc est grand, plus tu as de posts dessus. Encore ${(bib.total - rangs).toLocaleString("fr-FR")} posts à placer.`));
    M.style.height = `${fin + bas}px`;
    return M;
  },
  famille(L, H, f) {
    return h("div.plan.plein", { vars: { height: `${H}px` } }, decouper(sujets(FAMILLES[f]), 0, 0, L, H).map((r) => r.faire(r)));
  },
  moment(L, H, m) {
    const haut = L < 800 ? 1100 : H;
    return h("div.plan.plein", { vars: { height: `${haut}px` } }, decouper(plats(m), 0, 0, L, haut).map((r) => r.faire(r)));
  },
  plat(L, H, m, c) {
    const l = recettes(m, c), col = L < 560 ? 2 : Math.max(3, Math.min(5, Math.round(Math.sqrt((l.length * L) / H)))), couleur = C_PLAT[c];
    return h("div.mosaique", { vars: { "--c": couleur, "--e": encreSur(couleur), "--melange": encreSur(couleur) === "#ffffff" ? "#000" : "#fff", "--col": Math.min(col, l.length), "min-height": `${H}px` } }, l.map((r, i) => {
      const a = h("a.tuile", { href: adresse("cuisine", m, c, r.code), vars: { "--t": `${(i % 4) * 5}%` }, onclick: () => { depart = a.getBoundingClientRect(); } },
        h("strong", {}, r.titre), h("small", {}, `@${post(r.code).auteur}`), h("small.etat", {}, r.ecrit ? "Recette écrite" : "Dans les images"));
      return a;
    }));
  },
  recette(_, __, m, c, code) {
    const r = recette(code), p = post(code), d = plat(c);
    return h("div.page.recette", { vars: { "--c": C_PLAT[c], "--e": encreSur(C_PLAT[c]) } },
      h("div.couleur", {}, h("h1", {}, r.titre), h("p", {}, `@${p.auteur}, ${jour(p.date)}`), h("div.actions", {}, lienPost(code), boutonCopier(p.texte, "Copier le texte")),
        apercu(code), doubles(code).length > 0 && h("p", {}, "Doublon retiré : tu avais gardé ce post deux fois."), d),
      h("div.blanc", {}, h("h2", {}, r.ecrit ? "Mot à mot" : "La recette est dans les images du post"), motAMot(code)));
  },
  sujet(_, __, id) {
    const s = sujet(id), c = C_IA[FAMILLES.indexOf(s.famille)];
    return h("div.page", { vars: { "--c": c, "--e": encreSur(c) } },
      h("div.couleur", {}, h("h1", {}, s.nom), s.explication.map((t) => h("p.grand", {}, t)), s.desaccord && h("p.savoir", {}, h("strong", {}, "À savoir. "), s.desaccord),
        h("div.essai", {}, h("strong", {}, "À essayer"), h("p", {}, s.essayer), boutonCopier(s.essayer, "Copier la phrase")),
        h("p.reserve", {}, "Écrit à partir de tes posts seulement, rien n'a été vérifié ailleurs.", s.installe && " Déjà sur ton Mac.")),
      h("div.blanc", {}, h("h2", {}, `Ce qu'ajoute chacun des ${comptes(s)} comptes`), s.sources.map((x) => h(`details${x.meme ? ".pareil" : ""}`, {},
        h("summary", {}, h("strong", {}, `@${post(x.code).auteur}`), h("time", {}, jour(post(x.code).date)), h("span", {}, x.meme && h("em", {}, `Comme @${post(x.meme).auteur}. `), x.apport)),
        h("div.dedans", {}, motAMot(x.code), h("div.actions", {}, lienPost(x.code)), apercu(x.code))))));
  },
};

const etape = ([type, a, b, code]) => {
  const base = [["Ma carte", "#/"]];
  if (type === "ia" && sujet(a)) { const f = sujet(a).famille; return { ecran: "sujet", args: [a], fil: [...base, [f, adresse("famille", String(FAMILLES.indexOf(f)))], [sujet(a).nom]] }; }
  if (type === "famille" && FAMILLES[a]) return { ecran: "famille", args: [a], fil: [...base, [FAMILLES[a]]] };
  if (type === "cuisine" && MOMENTS[a]) {
    const f = [...base, [MOMENTS[a], adresse("cuisine", a)]];
    if (!CATS[b]) return { ecran: "moment", args: [a], fil: f };
    f.push([CATS[b], adresse("cuisine", a, b)]);
    return recette(code) ? { ecran: "recette", args: [a, b, code], fil: [...f, [recette(code).titre]] } : { ecran: "plat", args: [a, b], fil: f };
  }
  return { ecran: "carte", args: [], fil: base };
};

let actuel, profondeur = 0;
const dessiner = () => scene.replaceChildren(ECRANS[actuel.ecran](scene.clientWidth, innerHeight - 50, ...actuel.args));
surNavigation((c) => {
  actuel = etape(c);
  fil.replaceChildren(...actuel.fil.map(([nom, vers], i, l) => (i === l.length - 1 ? h("span", { "aria-current": "page" }, nom) : h("a", { href: vers }, nom))));
  dessiner();
  scrollTo(0, 0);
  const n = actuel.fil.length, r = depart, e = scene.firstElementChild;
  if (!calme.matches) {
    if (r && n > profondeur) e.animate([{ transformOrigin: "0 0", transform: `translate(${r.left}px, ${r.top - 50}px) scale(${r.width / scene.clientWidth}, ${r.height / (innerHeight - 50)})` }, { transformOrigin: "0 0", transform: "none" }], { duration: 430, easing: "cubic-bezier(.2, .8, .2, 1)" });
    else if (profondeur) e.animate([{ transform: "scale(1.12)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260, easing: "ease-out" });
  }
  depart = null;
  profondeur = n;
});
let largeur = innerWidth, hauteur = innerHeight;
addEventListener("resize", () => {
  if (["recette", "sujet"].includes(actuel.ecran) || (largeur === innerWidth && Math.abs(hauteur - innerHeight) < 90)) return;
  [largeur, hauteur] = [innerWidth, innerHeight];
  dessiner();
});

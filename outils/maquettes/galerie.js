import { CATS, MOMENTS, adresse, apercu, bib, bilan, boutonCopier, calme, chercher, comptes, debut, doubles, h, jour, lienPost, motAMot, parFraicheur, pluriel, post, rangement, recette, recettes, sujet, surNavigation } from "./commun.js";
import { credit, photo } from "./photos.js";
import { rubans, teintes } from "./rubans.js";

const vue = document.getElementById("vue");
/* ---------- Les couvertures ---------- */
// Teintes minérales des livres de cuisine : [papier, encre]
const PAPIERS = [["#dfe5dc", "#24352c"], ["#2f4a3f", "#eef2ec"], ["#e9e2ea", "#3b2a41"], ["#7d2f3b", "#fbeeee"], ["#dbe5ec", "#1f3747"], ["#f3f4f1", "#1f2622"], ["#39506a", "#eef3f8"], ["#e8dfc9", "#3a3018"]];
const nombre = (mot) => [...mot].reduce((t, c) => (t * 33 + c.charCodeAt(0)) >>> 0, 11);

function livreIA(s) {
  const [a, b] = teintes(s), modele = ["nuit", "jour", "plein"][nombre(s.id) % 3], clair = modele === "jour";
  return h(`div.livre.ia.${modele}`, { vars: { "--a": a, "--b": b } }, rubans(s, { axe: modele === "nuit" ? "y" : "x", clair, brins: 30, centre: { nuit: 0.5, jour: 0.62, plein: 0.34 }[modele] }), h("div.mots", {}, h("strong", {}, s.nom), h("small", {}, `${comptes(s)} ${comptes(s) > 1 ? "comptes, une explication" : "compte"}`)));
}
function livreCuisine(r) {
  const n = nombre(r.code), modele = ["pleine", "fenetre", "bande", "ronde"][n % 4], [papier, encre] = PAPIERS[(n >>> 4) % PAPIERS.length], clair = modele !== "pleine";
  return h(`div.livre.plat.${modele}`, { vars: { "--papier": papier, "--encre": encre } }, h("div.image", {}, photo(r.cat, { clair, l: 560, h: modele === "bande" ? 420 : modele === "ronde" ? 560 : 720 })), h("div.mots", {}, h("strong", {}, r.titre), h("small", {}, `@${post(r.code).auteur}`)));
}
function livrePost(p, avecEtat) {
  const r = avecEtat && rangement(p.code);
  return h("div.livre.mot", {}, h("p", { dir: "auto" }, debut(p.code, 170)), h("small", {}, `@${p.auteur}, ${jour(p.date)}`), avecEtat && h("small.etat", {}, r ? (r.meme ? `Doublon dans ${r.s.nom}` : `A rejoint ${r.s.nom}`) : "Pas encore rangé"));
}
const surMur = (cle, href, livre) => ({ cle, href, livre });
const deSujet = (s) => surMur(`ia-${s.id}`, adresse("ia", s.id), () => livreIA(s));
const dePlat = (r, m) => surMur(`plat-${r.code}`, adresse("cuisine", m ?? r.moments[0], r.code), () => livreCuisine(r));

const dePost = (p, avecEtat) => surMur(`post-${p.code}`, adresse("post", p.code), () => livrePost(p, avecEtat));

/* ---------- Ce que montre le mur ---------- */
const RAYONS = { tout: "Tout", ia: "IA et code", ...MOMENTS, derniers: "Derniers enregistrés" };
function contenu(rayon) {
  if (rayon === "ia") return parFraicheur().map(deSujet);
  if (rayon === "derniers") return bib.recents.map((code) => dePost({ code, ...post(code) }, true));
  if (MOMENTS[rayon]) { // une catégorie après l'autre : deux couvertures voisines n'ont pas la même photo
    const piles = Object.keys(CATS).map((c) => recettes(rayon, c)).filter((p) => p.length), mele = [];
    while (piles.some((p) => p.length)) for (const p of piles) if (p.length) mele.push(p.shift());
    return mele.map((r) => dePlat(r, rayon));
  }
  const ia = contenu("ia"), shabbat = contenu("s"), mur = [];
  while (ia.length) mur.push(ia.shift(), ...shabbat.splice(0, 1));
  return [...mur, ...shabbat.slice(0, 14)];
}

/* ---------- Le mur : des colonnes remplies une à une, l'ordre de lecture est gardé ---------- */
const mur = h("div.mur"), compte = h("p.compte", { "aria-live": "polite" });
let montre = [], cleMur = null; // cleMur : ce que le mur montre en ce moment (un rayon ou une recherche)
const nbColonnes = () => Math.max(2, Math.min(7, Math.floor((mur.clientWidth || innerWidth) / 226)));
function poser(liste, cle = cleMur) {
  montre = liste; cleMur = cle;
  const cols = Array.from({ length: nbColonnes() }, () => h("div.colonne")), hauteurs = cols.map(() => 0);
  mur.replaceChildren(...cols);
  for (const x of liste) {
    const i = hauteurs.indexOf(Math.min(...hauteurs)), a = h("a.sur-mur", { href: x.href, "data-cle": x.cle }, x.livre());
    cols[i].append(a);
    hauteurs[i] += a.offsetHeight + 22;
  }
}
let colonnes = 0;
addEventListener("resize", () => { if (mur.isConnected && nbColonnes() !== colonnes) { colonnes = nbColonnes(); poser(montre); } });

/* ---------- L'accueil ---------- */
let tour = 0, attente, rayonIci = "tout", hautDuMur = 0;
const champ = h("input", { id: "mot", type: "search", autocomplete: "off", placeholder: "Que cherches-tu ?", "aria-label": "Que cherches-tu ?", oninput: (e) => { clearTimeout(attente); attente = setTimeout(() => filtrer(e.target.value), 160); } });
async function filtrer(q) {
  const moi = ++tour, mot = q.trim();
  marquerRayon();
  if (mot.length < 2) { compte.replaceChildren(); poser(contenu(rayonIci), `r:${rayonIci}`); history.replaceState(null, "", adresse("rayon", rayonIci)); return; }
  const r = await chercher(mot);
  if (moi !== tour) return;
  history.replaceState(null, "", adresse("chercher", mot));
  compte.replaceChildren(bilan(r));
  poser([...r.sujets.map(deSujet), ...r.recettes.map((x) => dePlat(x)), ...r.posts.map((p) => dePost(p))], `q:${mot}`);
}
const rayons = h("nav.rayons", { "aria-label": "Rayons" });
const marquerRayon = () => rayons.replaceChildren(...Object.entries(RAYONS).map(([k, nom]) => h("a", { href: adresse("rayon", k), "aria-current": champ.value.trim().length < 2 && k === rayonIci ? "page" : null, onclick: () => { champ.value = ""; } }, nom)));
const accueil = h("div.accueil", {}, h("header", {}, champ, rayons, compte), mur);

/* ---------- Un livre ouvert ---------- */
const actions = (code) => h("div.actions", {}, lienPost(code), boutonCopier(post(code).texte, "Copier le texte"));
function ouvert(type, reste) {
  if (type === "ia") {
    const s = sujet(reste[0]), livre = livreIA(s), image = livre.querySelector("canvas");
    return { cle: `ia-${s.id}`, livre, page: [h("h1.sur-couverture", {}, s.nom), h("p.ligne.grande", {}, s.ligne), s.explication.map((t) => h("p.texte", {}, t)), s.desaccord && h("p.savoir", {}, h("strong", {}, "À savoir. "), s.desaccord), h("h2", {}, "À essayer"), h("p", {}, s.essayer), h("div.actions", {}, boutonCopier(s.essayer, "Copier la phrase")),
      h("h2", {}, comptes(s) > 1 ? "Ce que chacun ajoute" : "D'où ça vient"), h("div.sources", {}, s.sources.map((x, i) => h("details", { onpointerenter: () => image.allumer(i), onpointerleave: () => image.allumer(null) }, h("summary", {}, h("strong", {}, `@${post(x.code).auteur}`), h("time", {}, jour(post(x.code).date)), h("span", {}, x.meme && h("em", {}, `Comme @${post(x.meme).auteur}. `), x.apport)), h("div.dedans", {}, motAMot(x.code), actions(x.code), apercu(x.code))))),
      h("p.note", {}, "Écrit à partir de tes posts seulement, rien n'a été vérifié ailleurs.", s.installe && " Déjà sur ton Mac.")] };
  }
  if (type === "cuisine") {
    const r = recette(reste[1]), clair = !livreCuisine(r).classList.contains("pleine");
    return { cle: `plat-${r.code}`, livre: livreCuisine(r), sous: credit(r.cat, clair), page: [h("h1.sur-couverture", {}, r.titre), h("p.ligne.grande", {}, `${CATS[r.cat]}, par @${post(r.code).auteur}, ${jour(post(r.code).date)}`), actions(r.code), apercu(r.code), !r.ecrit && h("p.savoir", {}, h("strong", {}, "La recette est dans les images. "), "Le texte du post ne la contient pas."), doubles(r.code).length > 0 && h("p.savoir", {}, "Doublon retiré : tu avais gardé ce post deux fois."), h("h2", {}, "Mot à mot"), motAMot(r.code),
      h("h2", {}, "Sur la même étagère"), h("div.etagere", {}, recettes(reste[0], r.cat).filter((x) => x.code !== r.code).slice(0, 4).map((x) => h("a", { href: adresse("cuisine", reste[0], x.code) }, livreCuisine(x))))] };
  }
  const p = { code: reste[0], ...post(reste[0]) }, r = rangement(p.code);
  return { cle: `post-${p.code}`, livre: r ? livreIA(r.s) : livrePost(p), page: [h("h1", {}, `@${p.auteur}`), h("p.ligne", {}, jour(p.date), r && [", dans ", h("a", { href: adresse("ia", r.s.id) }, r.s.nom)]), actions(p.code), apercu(p.code), motAMot(p.code)] };
}

let dernierePage = "#/";
surNavigation(([type = "rayon", ...reste]) => {
  const bon = type === "ia" ? sujet(reste[0]) : type === "cuisine" ? MOMENTS[reste[0]] && recette(reste[1]) : type === "post" && post(reste[0]);
  const dessiner = () => {
    if (bon) {
      const { livre, sous, page } = ouvert(type, reste);
      vue.replaceChildren(h("article.ouvert", {}, h("div.gauche", {}, h("a.retour", { href: dernierePage }, "Retour au mur"), livre, sous), h("div.page", {}, page)));
      scrollTo(0, 0);
      return;
    }
    const mot = type === "chercher" ? reste[0] ?? "" : "", rayon = type === "rayon" && RAYONS[reste[0]] ? reste[0] : mot ? rayonIci : "tout", memeMur = cleMur === (mot ? `q:${mot}` : `r:${rayon}`);
    rayonIci = rayon;
    if (vue.firstChild !== accueil) vue.replaceChildren(accueil);
    champ.value = mot;
    marquerRayon();
    if (!memeMur) { compte.replaceChildren(); mot ? filtrer(mot) : poser(contenu(rayon), `r:${rayon}`); }
    colonnes = nbColonnes();
    scrollTo(0, memeMur ? hautDuMur : 0);
  };
  if (bon && vue.firstChild === accueil) dernierePage = adresse(...(champ.value.trim().length > 1 ? ["chercher", champ.value.trim()] : ["rayon", rayonIci]));
  // La couverture cliquée glisse à gauche, et revient à sa place.
  const cle = bon ? (type === "ia" ? `ia-${reste[0]}` : type === "cuisine" ? `plat-${reste[1]}` : `post-${reste[0]}`) : vue.dataset.cle;
  const marquer = () => { const e = vue.querySelector(".gauche > .livre") ?? [...mur.querySelectorAll(".sur-mur")].find((a) => a.dataset.cle === cle)?.firstChild; if (e && vue.contains(e)) e.style.viewTransitionName = "couverture"; return e; };
  if (!document.startViewTransition || calme.matches || document.hidden || !vue.firstChild || (!bon && vue.firstChild === accueil)) { dessiner(); }
  else {
    const avant = marquer(), t = document.startViewTransition(() => { if (avant) avant.style.viewTransitionName = ""; dessiner(); marquer(); });
    t.finished.finally(() => document.querySelectorAll(".livre").forEach((l) => { l.style.viewTransitionName = ""; })).catch(() => {});
  }
  vue.dataset.cle = cle ?? "";
});
addEventListener("scroll", () => { if (vue.firstChild === accueil) hautDuMur = scrollY; }, { passive: true });
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && vue.firstChild !== accueil) location.hash = dernierePage;
  if (e.key === "/" && vue.firstChild === accueil && document.activeElement !== champ) { e.preventDefault(); champ.focus(); scrollTo(0, 0); }
});

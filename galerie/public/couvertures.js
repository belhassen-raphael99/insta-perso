// Les couvertures du mur. Un sujet IA = des rubans ; un plat ou une séance = une photo d'ambiance ou des lettres ; un post = son résumé.
import { mots, sens } from "./langue.js";
import { GENRES, aLire, bib, comptes, debut, h, jour, pluriel, post } from "./outils.js";
import { distribuer, photo } from "./photos.js";
import { rubans, teintes } from "./rubans.js";

const nombre = (mot) => [...mot].reduce((t, c) => (t * 33 + c.charCodeAt(0)) >>> 0, 11);
// [papier, encre] : teintes minérales pour la cuisine, plus franches pour le sport
const CUISINE = [["#dfe5dc", "#24352c"], ["#2f4a3f", "#eef2ec"], ["#e9e2ea", "#3b2a41"], ["#7d2f3b", "#fbeeee"], ["#dbe5ec", "#1f3747"], ["#f3f4f1", "#1f2622"], ["#39506a", "#eef3f8"], ["#e8dfc9", "#3a3018"]];
const SPORT = [["#17303b", "#e6f1f4"], ["#c9dde2", "#12313c"], ["#d8502f", "#fff5f0"], ["#f2f3f0", "#1c2224"], ["#2b3a8c", "#eef0ff"], ["#e3e0d3", "#2b2a20"]];
const TEINTES = [20, 48, 68, 152, 176, 200, 226, 250, 276, 304, 332, 356]; // sans les verts olive, ternes en foncé
const PHOTOS = new Map([...distribuer(bib.recettes.filter((r) => !r.double), (r) => r.cat), ...distribuer(bib.sport.filter((s) => !s.double), () => "sport")]);
export const photoDe = (code) => PHOTOS.get(code);

export function livreSujet(s) {
  const [a, b] = teintes(s), modele = ["nuit", "jour", "plein"][nombre(s.id) % 3], n = comptes(s);
  return h(`div.livre.ia.${modele}`, { vars: { "--a": a, "--b": b } },
    rubans(s, { axe: modele === "nuit" ? "y" : "x", clair: modele === "jour", centre: { nuit: 0.5, jour: 0.62, plein: 0.34 }[modele] }),
    h("div.mots", {}, h("strong", {}, s.nom), h("small", {}, `${pluriel(n, "compte")}${n > 1 ? ", une explication" : ""}`)));
}

function livreFiche(f, couleurs, sous) {
  const n = nombre(f.code), p = photoDe(f.code), [papier, encre] = couleurs[(n >>> 4) % couleurs.length];
  const modele = p ? ["pleine", "fenetre", "bande", "ronde"][n % 4] : ["lettres", "lettres.haute"][n % 2];
  return h(`div.livre.plat.${modele}`, { ...sens(f), vars: { "--papier": papier, "--encre": encre } },
    p && h("div.image", {}, photo(p, { h: { bande: 420, ronde: 560 }[modele] ?? 720 })),
    h("div.mots", {}, h("strong", {}, f.titre), h("small", {}, sous.map((x) => h("span", { dir: "auto" }, x)))));
}
export const livreRecette = (r) => livreFiche(r, CUISINE, [`@${post(r.code).auteur}`]);
export const livreSeance = (s) => livreFiche(s, SPORT, [s.rayons.includes("anneaux-possible") && mots(s).faisableCourt, `@${post(s.code).auteur}`].filter(Boolean));

/** Un post seul. Sa couleur dit de quoi il parle : même outil, même teinte ; sans outil, la teinte du thème. */
export function livrePost(p) {
  const m = mots(p), bas = h("small", {}, p.outil && h("span", { dir: "auto" }, p.outil), h("span", { dir: "auto" }, `@${p.auteur}, ${jour(p.date, m.locale)}`));
  if (!p.texte) return h("div.livre.mot", sens(p), h("p", {}, m.pasDeTexteCourt), bas);
  if (!p.resume) return h("div.livre.mot", sens(p), h("p", { dir: "auto" }, debut(aLire(p))), bas);
  const teinte = TEINTES[(p.outil ? nombre(p.outil) : bib.themes.findIndex((t) => t.cle === p.theme) * 5) % TEINTES.length];
  return h(`div.livre.resume.${["pale", "moyen", "pale", "fonce"][nombre(p.code) % 4]}`, { ...sens(p), vars: { "--t": teinte } }, h("strong", {}, p.resume), bas);
}

/** Une chose de la veille : sa teinte dit son genre (toutes les skills se ressemblent), sa ligne dit à quoi elle sert. */
export function livreVeille(f) {
  const teinte = TEINTES[(Object.keys(GENRES).indexOf(f.genre) * 5 + 1) % TEINTES.length], fond = ["aEssayer", "peutEtre"].includes(f.etat) ? ["fonce", "moyen"] : ["pale", "moyen"];
  return h(`div.livre.resume.${fond[nombre(f.id) % 2]}`, { vars: { "--t": teinte } }, h("strong", {}, f.nom),
    h("small", {}, f.ce && h("span", {}, debut(f.ce, 110)), h("span", {}, `${GENRES[f.genre][0]}, ${pluriel(f.posts.length, "post")}`)));
}

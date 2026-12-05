import { CATS, FAMILLES, MOMENTS, adresse, apercu, bib, boutonCopier, calme, catsDe, comptes, debut, dernier, doubles, h, jour, lienPost, motAMot, pluriel, post, prochainVendredi, recette, recettes, sujet, surNavigation } from "./commun.js";
import { plat } from "./plats.js";

const vue = document.getElementById("vue");
const PAPIERS = ["blanc", "jaune", "rose", "vert", "bleu", "gris"];
let moment = "s";

const retour = (vers, texte) => h("a.retour", { href: vers }, h("span", { "aria-hidden": "true" }, "‹"), texte);

/* ---------- Le bureau : un tas de feuilles par sujet, une feuille par post ---------- */
const tas = (s) => h(`a.tas.${PAPIERS[FAMILLES.indexOf(s.famille)]}`, { href: adresse("ia", s.id) },
  s.sources.slice(1).map((_, i) => h("i", { "aria-hidden": "true", vars: { "--n": i + 1, "--a": `${((i * 37) % 7) - 3}deg`, "--x": `${((i * 53) % 9) - 4}px` } })),
  h("span.feuille", {}, h("strong", {}, s.nom), h("span", {}, s.ligne), h("small", {}, pluriel(s.sources.length, "post"), s.installe && h("b", {}, "déjà sur ton Mac"))));

const bureau = (entier) => h("section.bureau", { "aria-label": "IA et code" },
  h("header", {}, entier && retour("#/", "Accueil"), h("h2", {}, h("a", { href: adresse("ia") }, "IA et code")),
    h("p", {}, `${bib.sujets.length} sujets. Quand plusieurs comptes parlent de la même chose, tu lis une seule explication.`)),
  entier
    ? FAMILLES.map((f) => h("div.famille", {}, h("h3", {}, f), h("div.tas-liste", {}, bib.sujets.filter((s) => s.famille === f).map(tas))))
    : h("div.tas-liste", {}, [...bib.sujets].sort((a, b) => dernier(b).localeCompare(dernier(a))).map(tas)));

const unSujet = (s) => h("section.bureau.ouvert", {}, retour(adresse("ia"), "IA et code"),
    h("div.sujet", {},
      h(`article.grande-feuille.${PAPIERS[FAMILLES.indexOf(s.famille)]}`, {},
        h("h1", {}, s.nom), h("p.chapo", {}, `Ce que disent ${comptes(s)} comptes, en une seule fois.`),
        s.explication.map((t) => h("p", {}, t)),
        s.desaccord && h("aside.attention", {}, h("strong", {}, "À savoir"), h("p", {}, s.desaccord)),
        h("div.essayer", {}, h("strong", {}, "À essayer dans Claude Code"), h("p", {}, s.essayer), boutonCopier(s.essayer, "Copier la phrase")),
        h("small.reserve", {}, "Écrit à partir de tes posts seulement, rien n'a été vérifié ailleurs.", s.installe && " Ce skill est déjà sur ton Mac.")),
      h("div.sources", {}, h("h2", {}, "Ce que chacun ajoute"),
        s.sources.map((x) => {
          const p = post(x.code);
          return h(`details.source${x.meme ? ".pareil" : ""}`, {},
            h("summary", {}, h("strong", {}, `@${p.auteur}`), h("time", {}, jour(p.date)),
              x.meme && h("em", {}, `Dit la même chose que @${post(x.meme).auteur}`), h("span", {}, x.apport)),
            h("div.dedans", {}, motAMot(x.code), h("div.actions", {}, lienPost(x.code), apercu(x.code))));
        }))));

/* ---------- La table ---------- */
/** Pose les plats sur la nappe, puis les écarte jusqu'à ce qu'aucun ne se touche. */
function poser(nappe) {
  const plats = [...nappe.querySelectorAll(".plat")];
  const L = nappe.clientWidth, H = nappe.clientHeight;
  if (!L || !H) return;
  if (L < 560) { // Téléphone : deux plats par ligne, sans hasard.
    const rangs = Math.ceil(plats.length / 2);
    nappe.style.minHeight = `${rangs * 215}px`;
    return plats.forEach((p, i) => {
      const t = Math.min(L * 0.4, 100 + 9 * Number(p.dataset.n) ** 0.5);
      for (const [k, v] of [["--x", L * (i % 2 ? 0.74 : 0.26)], ["--y", (i >> 1) * 215 + 90], ["--t", t]]) p.style.setProperty(k, `${v}px`);
    });
  }
  nappe.style.minHeight = "";
  // Chaque plat réserve un rond qui contient aussi son étiquette, écrite dessous.
  const poids = plats.map((p) => Number(p.dataset.n) ** 0.5 + 1.9);
  let unite = Math.sqrt((L * H) / poids.reduce((t, x) => t + x * x, 0)) * 0.98, pts = [], choc = 1;
  for (let essai = 0; essai < 24 && choc >= 1; essai++, unite *= 0.95) {
    pts = poids.map((k, i) => {
      const t = Math.min(270, unite * k), angle = i * 2.4 - 1.2, loin = Math.sqrt(i / plats.length);
      return { t, r: Math.max(t / 2 + 19, 76), x: L / 2 + Math.cos(angle) * loin * L * 0.45, y: H / 2 + Math.sin(angle) * loin * H * 0.45 };
    });
    for (let tour = 0; tour < 500 && choc >= 1 || tour === 0; tour++) {
      choc = 0;
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const p = pts[i], q = pts[j], dx = q.x - p.x || 0.1, dy = q.y - p.y || 0.1, d = Math.hypot(dx, dy), trop = p.r + q.r - d;
        if (trop > 0.5) { choc += trop; const k = trop / d / 2; p.x -= dx * k; p.y -= dy * k; q.x += dx * k; q.y += dy * k; }
      }
      for (const p of pts) { p.x = Math.max(p.r, Math.min(L - p.r, p.x)); p.y = Math.max(p.r, Math.min(H - p.r, p.y)); }
    }
    if (choc < 1) break;
    choc = essai < 23 ? 1 : 0;
  }
  plats.forEach((p, i) => { p.style.setProperty("--x", `${pts[i].x}px`); p.style.setProperty("--y", `${pts[i].y - 17}px`); p.style.setProperty("--t", `${pts[i].t}px`); });
}

const table = (entier) => {
  const nappe = h("div.nappe", {}, catsDe(moment).sort((a, b) => b[1] - a[1]).map(([c, n]) =>
    h("a.plat", { href: adresse("cuisine", moment, c), "data-n": n }, plat(c), h("span", {}, h("strong", {}, CATS[c]), h("small", {}, pluriel(n, c === "menu" ? "menu" : "recette"))))));
  new ResizeObserver(() => poser(nappe)).observe(nappe);
  return h(`section.table.nappe-${moment}`, { "aria-label": "Cuisine" },
    h("header", {}, entier && retour("#/", "Accueil"),
      h("h2", {}, h("a", { href: adresse("cuisine", moment) }, MOMENTS[moment])),
      h("p", {}, moment === "s" ? `Prochain Shabbat : ${prochainVendredi()} au soir.` : `${pluriel(recettes(moment).length, "post")}.`, " Choisis un plat."),
      h("nav.moments", { "aria-label": "Occasions" }, Object.entries(MOMENTS).map(([m, nom]) =>
        h("button", { type: "button", "aria-pressed": String(m === moment), onclick: () => { moment = m; entier ? (location.hash = adresse("cuisine", m)) : accueil(); } }, nom)))),
    nappe);
};

const uneCategorie = (c) => h(`section.table.ouvert.nappe-${moment}`, {}, retour(adresse("cuisine", moment), MOMENTS[moment]),
  h("div.categorie", {},
    h("div.grand-plat", {}, plat(c), h("h1", {}, CATS[c]), h("p", {}, `${pluriel(recettes(moment, c).length, "post")} pour ${MOMENTS[moment]}`),
      h("nav.autres", { "aria-label": "Autres plats" }, catsDe(moment).filter(([x]) => x !== c).map(([x]) => h("a", { href: adresse("cuisine", moment, x) }, plat(x), CATS[x])))),
    h("ul.fiches", {}, recettes(moment, c).map((r) => h("li", {}, h("a.fiche", { href: adresse("cuisine", moment, c, r.code) },
      h("strong", {}, r.titre), h("small", {}, `@${post(r.code).auteur}`), h("span.debut", { dir: "auto" }, debut(r.code)),
      h(`b.${r.ecrit ? "ecrit" : "images"}`, {}, r.ecrit ? "Recette écrite" : "Recette dans les images")))))));

const uneRecette = (c, code) => {
  const r = recette(code), p = post(code), d = doubles(code);
  return h(`section.table.ouvert.nappe-${moment}`, {}, retour(adresse("cuisine", moment, c), CATS[c]),
    h("article.recette", {},
      h("div.carte-recette", {}, h("div.vignette", {}, plat(c)), h("h1", {}, r.titre), h("p", {}, `@${p.auteur}, ${jour(p.date)}`),
        h("div.actions", {}, lienPost(code), boutonCopier(p.texte, "Copier le texte")), apercu(code),
        d.length > 0 && h("p.double", {}, `Tu avais aussi gardé ce post une autre fois, le ${d.map((x) => jour(post(x.code).date)).join(" et le ")}. Il n'apparaît plus qu'ici.`)),
      h("div.papier", {}, h("h2", {}, r.ecrit ? "Mot à mot, comme dans le post" : "La recette est dans les images"),
        !r.ecrit && h("p.note", {}, "Le texte du post ne la contient pas. Ouvre le post pour faire défiler les images."), motAMot(code))));
};

function afficher(...noeuds) {
  const faire = () => { vue.replaceChildren(...noeuds); scrollTo(0, 0); };
  if (!document.startViewTransition || calme.matches || document.hidden) return faire();
  document.startViewTransition(faire).ready.catch(() => {});
}
const accueil = () => { vue.className = "deux"; afficher(bureau(false), table(false)); };

surNavigation(([monde, a, b, code]) => {
  if (monde === "cuisine" && MOMENTS[a]) moment = a;
  if (!monde) return accueil();
  vue.className = "un";
  if (monde === "ia") return afficher(sujet(a) ? unSujet(sujet(a)) : bureau(true));
  afficher(recette(code) ? uneRecette(b, code) : CATS[b] ? uneCategorie(b) : table(true));
});

import { CATS, FAMILLES, MOMENTS, adresse, apercu, bib, boutonCopier, catsDe, comptes, debut, dernier, doubles, h, jour, lienPost, motAMot, pluriel, post, recette, recettes, sujet, surNavigation } from "./commun.js";
import { plat } from "./plats.js";

const nav = h("nav.menu", { "aria-label": "Bibliothèque" }), liste = h("section.liste", { "aria-label": "Liste" }), lecture = h("article.lecture-pane", { tabindex: "-1" });
document.getElementById("vue").append(nav, liste, lecture);

/* ---------- Où est rangé chaque post ---------- */
const rangement = (code) => {
  for (const s of bib.sujets) {
    const x = s.sources.find((y) => y.code === code);
    if (x) return { s, meme: x.meme };
  }
  return null;
};

/** Douze mois sur une ligne, un point par post : on voit d'un coup d'œil si le sujet est chaud. */
function ligneDuTemps(s) {
  const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 132 16");
  svg.setAttribute("class", "temps");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", `${pluriel(s.sources.length, "post")}, le dernier le ${jour(dernier(s))}`);
  const trace = (nom, a) => { const e = document.createElementNS(NS, nom); for (const k in a) e.setAttribute(k, a[k]); svg.append(e); return e; };
  trace("line", { x1: 4, x2: 128, y1: 8, y2: 8, class: "axe" });
  const fin = Date.now(), an = 365 * 864e5;
  for (const x of s.sources) {
    const p = post(x.code), k = Math.max(0, 1 - (fin - new Date(p.date)) / an);
    const t = document.createElementNS(NS, "title");
    t.textContent = `@${p.auteur}, ${jour(p.date)}`;
    trace("circle", { cx: 4 + k * 124, cy: 8, r: 4, class: x.meme ? "pareil" : "" }).append(t);
  }
  return svg;
}

/* ---------- Colonne 1 ---------- */
const champ = h("input", { type: "search", id: "q", placeholder: "Chercher un mot", autocomplete: "off" });
let attente;
champ.addEventListener("input", () => {
  clearTimeout(attente);
  attente = setTimeout(() => { location.hash = champ.value.trim() ? adresse("cherche", champ.value.trim()) : adresse("ia", "tout"); }, 220);
});
const entree = (vers, nom, n, icone) => h("a", { href: adresse(...vers), "data-vers": vers.join("/") }, icone, h("span", {}, nom), h("small", {}, n));
nav.append(
  h("label.cache", { for: "q" }, "Chercher"), champ,
  h("div.bloc", {}, entree(["recu"], "Derniers enregistrés", bib.recents.length)),
  h("div.bloc.ia", {}, h("h2", {}, "IA et code"), entree(["ia", "tout"], "Tous les sujets", bib.sujets.length),
    FAMILLES.map((f, i) => entree(["ia", String(i)], f, bib.sujets.filter((s) => s.famille === f).length))),
  h("div.bloc.cuisine", {}, h("h2", {}, "Cuisine"), Object.entries(MOMENTS).map(([m, nom]) => entree(["cuisine", m], nom, recettes(m).length))),
  h("p.touches", {}, h("kbd", {}, "↑"), h("kbd", {}, "↓"), " changer de fiche", h("br"), h("kbd", {}, "/"), ` chercher dans tes ${bib.total.toLocaleString("fr-FR")} posts`));

/* ---------- Colonne 2 ---------- */
const ligne = (base, code, ...dedans) => h("a.ligne", { href: adresse(...base, code), "data-code": code }, dedans);

const LISTES = {
  ia: ([f]) => {
    const l = bib.sujets.filter((s) => f === "tout" || s.famille === FAMILLES[f]).sort((a, b) => dernier(b).localeCompare(dernier(a)));
    return [h("header", {}, h("h1", {}, f === "tout" ? "IA et code" : FAMILLES[f]), h("p", {}, "Les sujets qui ont bougé en dernier sont en haut.")),
      l.map((s) => ligne(["ia", f], s.id, h("strong", {}, s.nom), h("span", {}, s.ligne),
        h("footer", {}, ligneDuTemps(s), h("small", {}, pluriel(comptes(s), "compte")), s.installe && h("small.oui", {}, "sur ton Mac"))))];
  },
  cuisine: ([m]) => [
    h("header", {}, h("h1", {}, MOMENTS[m]), h("nav.onglets", { "aria-label": "Plats" }, catsDe(m).map(([c, n]) =>
      h("button", { type: "button", onclick: () => document.getElementById(`cat-${c}`).scrollIntoView({ behavior: "smooth" }) }, plat(c), h("span", {}, CATS[c]), h("small", {}, n))))),
    catsDe(m).map(([c]) => h("section", { id: `cat-${c}` }, h("h2", {}, plat(c), CATS[c]),
      recettes(m, c).map((r) => ligne(["cuisine", m], r.code, h("strong", {}, r.titre),
        h("footer", {}, h("small", {}, `@${post(r.code).auteur}`), h(`small.${r.ecrit ? "oui" : "non"}`, {}, r.ecrit ? "écrite" : "dans les images"))))))],
  recu: () => [
    h("header", {}, h("h1", {}, "Derniers enregistrés"), h("p", {}, "Tes 40 derniers posts IA. Ceux qui parlent d'un sujet connu le rejoignent.")),
    bib.recents.map((c) => {
      const r = rangement(c);
      return ligne(["recu"], c, h("span.debut", { dir: "auto" }, debut(c, 96)),
        h("footer", {}, h("small", {}, `@${post(c).auteur}, ${jour(post(c).date)}`),
          r ? h("small.oui", {}, r.meme ? `doublon dans ${r.s.nom}` : `ajouté à ${r.s.nom}`) : h("small", {}, "pas encore rangé")));
    })],
  cherche: async ([q]) => {
    const r = await (await fetch(`/maquettes/recherche.json?q=${encodeURIComponent(q)}`)).json();
    for (const p of r.posts) bib.posts[p.code] ??= p;
    const bas = q.toLowerCase(), s = bib.sujets.filter((x) => `${x.nom} ${x.ligne}`.toLowerCase().includes(bas)), rec = bib.recettes.filter((x) => !x.double && x.titre.toLowerCase().includes(bas));
    return [h("header", {}, h("h1", {}, `« ${q} »`), h("p", {}, r.nombre ? `Ce mot est écrit dans ${pluriel(r.nombre, "post")}${r.nombre > 60 ? ". Voici les 60 plus récents" : ""}.` : "Aucun post ne contient ce mot. Essaie en hébreu ou en anglais.")),
      s.map((x) => ligne(["cherche", q], x.id, h("strong", {}, x.nom), h("footer", {}, h("small.oui", {}, "sujet")))),
      rec.map((x) => ligne(["cherche", q], x.code, h("strong", {}, x.titre), h("footer", {}, h("small.oui", {}, "recette"), h("small", {}, `@${post(x.code).auteur}`)))),
      r.posts.filter((p) => !rec.some((x) => x.code === p.code)).map((p) => ligne(["cherche", q], p.code, h("span.debut", { dir: "auto" }, debut(p.code, 96)), h("footer", {}, h("small", {}, `@${p.auteur}, ${jour(p.date)}`))))];
  },
};

/* ---------- Colonne 3 ---------- */
const ficheSujet = (s) => [
  h("header", {}, h("h1", {}, s.nom), h("p", {}, `${pluriel(s.sources.length, "post")} de ${pluriel(comptes(s), "compte")}, réunis en une explication.`, s.installe && " Déjà sur ton Mac.")),
  h("div.texte", {}, s.explication.map((t) => h("p", {}, t))),
  s.desaccord && h("p.savoir", {}, h("strong", {}, "À savoir. "), s.desaccord),
  h("div.essai", {}, h("div", {}, h("strong", {}, "À essayer"), h("p", {}, s.essayer)), boutonCopier(s.essayer)),
  h("h2", {}, "Ce que chacun ajoute"),
  h("div.sources", {}, s.sources.map((x) => h("details", {},
    h("summary", {}, h("strong", {}, `@${post(x.code).auteur}`), h("span", {}, x.meme && h("em", {}, `Comme @${post(x.meme).auteur}. `), x.apport), h("time", {}, jour(post(x.code).date))),
    h("div.dedans", {}, motAMot(x.code), h("p.actions", {}, lienPost(x.code)), apercu(x.code))))),
  h("p.reserve", {}, "Écrit à partir de tes posts seulement, rien n'a été vérifié ailleurs."),
];
const ficheRecette = (r) => [
  h("header", {}, h("h1", {}, r.titre), h("p", {}, `${CATS[r.cat]}, par @${post(r.code).auteur}, ${jour(post(r.code).date)}`)),
  h("p.actions", {}, lienPost(r.code), boutonCopier(post(r.code).texte, "Copier le texte")),
  !r.ecrit && h("p.savoir", {}, h("strong", {}, "Recette dans les images. "), "Le texte du post ne la contient pas."),
  doubles(r.code).length > 0 && h("p.savoir", {}, h("strong", {}, "Doublon retiré. "), "Tu avais gardé ce post deux fois."),
  h("div.deux", {}, h("div", {}, h("h2", {}, "Mot à mot"), motAMot(r.code)), h("aside", {}, apercu(r.code))),
];
const fichePost = (code) => {
  const r = rangement(code);
  return [h("header", {}, h("h1", {}, `@${post(code).auteur}`), h("p", {}, jour(post(code).date), r && [", rangé dans ", h("a", { href: adresse("ia", "tout", r.s.id) }, r.s.nom)])),
    h("p.actions", {}, lienPost(code), boutonCopier(post(code).texte, "Copier le texte")),
    h("div.deux", {}, h("div", {}, h("h2", {}, "Mot à mot"), motAMot(code)), h("aside", {}, apercu(code)))];
};

/* ---------- Assemblage ---------- */
const large = matchMedia("(min-width: 1001px)");
let cle = "", demande = 0;
surNavigation(async (c) => {
  const [type = "ia", ...reste] = LISTES[c[0]] ? c : ["ia", "tout", ...c.slice(2)];
  const args = type === "recu" ? [] : [reste[0] ?? "tout"], code = reste[args.length];
  const k = [type, ...args].join("/"), n = ++demande;
  if (k !== cle) {
    const contenu = await LISTES[type](args);
    if (n !== demande) return;
    cle = k;
    liste.replaceChildren(...contenu.flat(9));
    liste.className = `liste ${type}`;
    liste.scrollTop = 0;
    for (const a of nav.querySelectorAll("a")) a.toggleAttribute("aria-current", a.dataset.vers === k);
    if (type !== "cherche") champ.value = "";
    else if (document.activeElement !== champ) champ.value = args[0];
  }
  const choisi = code ?? (large.matches ? liste.querySelector(".ligne")?.dataset.code : undefined);
  document.body.dataset.etape = code ? "lecture" : "liste";
  for (const a of liste.querySelectorAll(".ligne")) a.toggleAttribute("aria-current", a.dataset.code === choisi);
  liste.querySelector(".ligne[aria-current]")?.scrollIntoView({ block: "nearest" });
  const fiche = !choisi ? [h("p.vide", {}, "Choisis une fiche à gauche.")] : sujet(choisi) ? ficheSujet(sujet(choisi)) : recette(choisi) ? ficheRecette(recette(choisi)) : fichePost(choisi);
  lecture.replaceChildren(h("a.retour", { href: type === "recu" ? adresse("recu") : adresse(type, ...args) }, "‹ Retour à la liste"), ...fiche.flat(9).filter(Boolean));
  lecture.scrollTop = 0;
});

addEventListener("keydown", (e) => {
  const tape = e.target.matches("input, textarea");
  if (e.key === "/" && !tape) { e.preventDefault(); champ.focus(); }
  if (e.key === "Escape" && tape) champ.blur();
  if (!["ArrowDown", "ArrowUp"].includes(e.key) || e.metaKey || e.ctrlKey || e.altKey) return;
  const l = [...liste.querySelectorAll(".ligne")], i = l.findIndex((a) => a.hasAttribute("aria-current"));
  const suivant = l[i + (e.key === "ArrowDown" ? 1 : -1)];
  if (suivant) { e.preventDefault(); location.replace(suivant.href); }
});

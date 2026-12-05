import { CATS, MOMENTS, adresse, apercu, bib, bilan, boutonCopier, calme, catsDe, chercher, comptes, debut, doubles, h, jour, lienPost, motAMot, parFraicheur, pluriel, post, prochainVendredi, rangement, recette, recettes, sujet, surNavigation } from "./commun.js";
import { credit, photo, teinte } from "./photos.js";
import { fondSujet, rubans } from "./rubans.js";

const vue = document.getElementById("vue");
const piece = (couleur) => document.documentElement.style.setProperty("--piece", couleur);

/* ---------- Le décor : il prend la couleur de ce que tu regardes ---------- */
function decor() {
  const boite = h("div.decor", { "aria-hidden": "true" });
  let cle;
  boite.montrer = (nom, faire, couleur) => {
    if (cle === nom) return;
    cle = nom;
    const plan = h("div.plan", { vars: { "--fond": couleur } }, faire());
    boite.append(plan);
    const vieux = [...boite.children].slice(0, -1);
    if (calme.matches || document.hidden || !vieux.length) { vieux.forEach((v) => v.remove()); return; }
    plan.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: "ease-out" }).finished.then(() => vieux.forEach((v) => v.remove())).catch(() => {});
  };
  return boite;
}

/* ---------- Une scène : un grand titre, et une rangée d'affiches qui le change ---------- */
function scene({ nom, entete, affiches, vers }) {
  const fond = decor(), titre = h("h2"), ligne = h("p.ligne"), lien = h("a.lire");
  const rangee = h("div.rangee", { role: "list" });
  let choisi = -1;
  const choisir = (i) => {
    if (i === choisi) return;
    const anime = choisi >= 0 && !calme.matches && !document.hidden;
    choisi = i;
    const a = affiches[i];
    fond.montrer(a.cle, a.decor, a.couleur);
    titre.replaceChildren(a.titre);
    ligne.replaceChildren(a.ligne);
    lien.replaceChildren(a.action);
    lien.href = a.href;
    [...rangee.children].forEach((x, k) => x.classList.toggle("choisie", k === i));
    if (anime) for (const e of [titre, ligne]) e.animate([{ opacity: 0.1 }, { opacity: 1 }], { duration: 380 });
  };
  affiches.forEach((a, i) => {
    let attente;
    rangee.append(h("a.affiche", { href: a.href, role: "listitem", onpointerenter: (e) => { if (e.pointerType === "mouse") attente = setTimeout(() => choisir(i), 110); }, onpointerleave: () => clearTimeout(attente), onfocus: () => choisir(i) },
      h("div.image", { vars: { "--fond": a.couleur } }, a.vignette()), h("strong", {}, a.titre), h("span", {}, a.compte)));
  });
  const pousser = (sens) => rangee.scrollBy({ left: sens * rangee.clientWidth * 0.7, behavior: calme.matches ? "auto" : "smooth" });
  choisir(0);
  return h("section.scene", { "aria-label": nom }, fond, h("div.devant", {}, entete, h("div.heros", {}, titre, ligne, lien),
    h("div.bande", {}, h("div.tete", {}, h("h3", {}, vers ? h("a", { href: vers }, nom) : nom), h("div.fleches", {},
      h("button", { type: "button", "aria-label": "Reculer", onclick: () => pousser(-1) }, "‹"), h("button", { type: "button", "aria-label": "Avancer", onclick: () => pousser(1) }, "›"))), rangee)));
}
const sceneIA = () => scene({
  nom: "IA et code",
  affiches: parFraicheur().map((s) => ({
    cle: s.id, titre: s.nom, ligne: s.ligne, href: adresse("ia", s.id), couleur: fondSujet(s), compte: pluriel(s.sources.length, "post"),
    action: s.sources.length > 1 ? `Lire ${comptes(s)} comptes en une fois` : "Lire", decor: () => rubans(s, { centre: 0.36, noeud: 0.8, brins: 30 }), vignette: () => rubans(s, { axe: "y", brins: 14 }),
  })),
});
const sceneCuisine = (m, entete) => scene({
  nom: MOMENTS[m], entete, vers: adresse("cuisine", m),
  affiches: catsDe(m).map(([c, n]) => ({
    cle: c, titre: CATS[c], href: adresse("cuisine", m, c), couleur: teinte(c), compte: pluriel(n, c === "menu" ? "menu" : "recette"), action: "Voir les recettes",
    ligne: m === "s" ? `Pour ${prochainVendredi()} au soir : ${recettes(m, c).slice(0, 2).map((r) => r.titre.toLowerCase()).join(", ")}…` : `${recettes(m, c).slice(0, 2).map((r) => r.titre).join(", ")}…`,
    decor: () => photo(c, { l: 2000 }), vignette: () => photo(c, { l: 420, h: 560 }),
  })),
});
const moments = (m) => h("nav.moments", { "aria-label": "Occasions" }, Object.entries(MOMENTS).map(([k, nom]) => h("a", { href: adresse("cuisine", k), "aria-current": k === m ? "page" : null }, nom)));

/* ---------- Les écrans ---------- */
const actions = (code) => h("div.actions", {}, lienPost(code), boutonCopier(post(code).texte, "Copier le texte"));
const derniers = (n) => h("ol.derniers", {}, bib.recents.slice(0, n).map((c) => {
  const r = rangement(c);
  return h("li", {}, h("a", { href: adresse("post", c) }, h("span.debut", { dir: "auto" }, debut(c, 120)), h("small", {}, `@${post(c).auteur}, ${jour(post(c).date)}`),
    h("em", {}, r ? (r.meme ? `Doublon dans ${r.s.nom}` : `A rejoint ${r.s.nom}`) : "Pas encore rangé")));
}));
const ECRANS = {
  accueil() {
    piece("#12151b");
    return [sceneIA(), sceneCuisine("s", null), h("section.suite", {}, h("div.autres", {}, ["r", "e", "q"].map((m) => h("a", { href: adresse("cuisine", m) }, h("div.image", { vars: { "--fond": teinte(m) } }, photo(m, { l: 900, h: 560 })), h("strong", {}, MOMENTS[m]), h("span", {}, pluriel(recettes(m).length, "post"))))),
      h("div.recents", {}, h("h2", {}, "Derniers enregistrés"), derniers(6), h("a.lire", { href: adresse("derniers") }, "Voir les 40 derniers")))];
  },
  ia([id]) {
    const s = sujet(id), image = rubans(s, { centre: 0.5, noeud: 0.82, brins: 34 });
    piece(fondSujet(s));
    const eclaire = (i) => ({ onpointerenter: () => image.allumer(i), onpointerleave: () => image.allumer(null) });
    return h("article.sujet", {}, h("div.ouverture", {}, image, h("div.titre", {}, h("h1", {}, s.nom), h("p.ligne", {}, s.ligne))),
      h("div.corps", {}, h("div.texte", {}, s.explication.map((t) => h("p", {}, t)), s.desaccord && h("p.savoir", {}, h("strong", {}, "À savoir. "), s.desaccord),
        h("div.essai", {}, h("h2", {}, "À essayer"), h("p", {}, s.essayer), boutonCopier(s.essayer, "Copier la phrase")),
        h("p.note", {}, "Écrit à partir de tes posts seulement, rien n'a été vérifié ailleurs.", s.installe && " Déjà sur ton Mac.")),
      h("div.sources", {}, h("h2", {}, "Ce que chacun ajoute"), h("p.note", {}, "Passe sur un compte : son ruban s'éclaire."), s.sources.map((x, i) => h("details", eclaire(i),
        h("summary", {}, h("strong", {}, `@${post(x.code).auteur}`), h("time", {}, jour(post(x.code).date)), h("span", {}, x.meme && h("em", {}, `Comme @${post(x.meme).auteur}. `), x.apport)),
        h("div.dedans", {}, motAMot(x.code), actions(x.code), apercu(x.code)))))));
  },
  cuisine([m, c, code]) {
    if (!c) { piece(teinte(m)); return [sceneCuisine(m, moments(m)), h("section.index", {}, catsDe(m).map(([k]) => h("div", {}, h("h2", {}, h("a", { href: adresse("cuisine", m, k) }, CATS[k])), h("ul", {}, recettes(m, k).map((r) => h("li", {}, h("a", { href: adresse("cuisine", m, k, r.code) }, r.titre)))))))]; }
    piece(teinte(c));
    const cadre = h("div.photo-fixe", { vars: { "--fond": teinte(c) } }, photo(c, { l: 1500 }), credit(c));
    if (!code) return h("article.moitie", {}, cadre, h("div.texte", {}, h("a.retour", { href: adresse("cuisine", m) }, MOMENTS[m]), h("h1", {}, CATS[c]),
      h("ul.carte", {}, recettes(m, c).map((r) => h("li", {}, h("a", { href: adresse("cuisine", m, c, r.code) }, h("strong", {}, r.titre), h("small", {}, `@${post(r.code).auteur}`, !r.ecrit && ", recette dans les images")))))));
    const r = recette(code);
    return h("article.moitie", {}, cadre, h("div.texte", {}, h("a.retour", { href: adresse("cuisine", m, c) }, CATS[c]), h("h1", {}, r.titre), h("p.ligne", {}, `@${post(code).auteur}, ${jour(post(code).date)}`), actions(code), apercu(code),
      !r.ecrit && h("p.savoir", {}, h("strong", {}, "La recette est dans les images. "), "Le texte du post ne la contient pas."), doubles(code).length > 0 && h("p.savoir", {}, "Doublon retiré : tu avais gardé ce post deux fois."), h("h2", {}, "Mot à mot"), motAMot(code)));
  },
  post([code]) {
    const r = rangement(code);
    piece(r ? fondSujet(r.s) : "#12151b");
    return h("article.seul", {}, h("a.retour", { href: adresse("derniers") }, "Derniers enregistrés"), h("h1", {}, `@${post(code).auteur}`), h("p.ligne", {}, jour(post(code).date), r && [", dans ", h("a", { href: adresse("ia", r.s.id) }, r.s.nom)]), actions(code), apercu(code), motAMot(code));
  },
  derniers() { piece("#12151b"); return h("article.seul", {}, h("h1", {}, "Derniers enregistrés"), h("p.ligne", {}, "Tes 40 derniers posts IA. Ceux qui parlent d'un sujet connu le rejoignent."), derniers(40)); },
  chercher([q = ""]) {
    piece("#12151b");
    const liste = h("div.trouve", { "aria-live": "polite" });
    let tour = 0, attente;
    const lancer = async (mot) => {
      const moi = ++tour;
      if (mot.trim().length < 2) return liste.replaceChildren(h("p.note", {}, `Un mot en français, en hébreu ou en anglais. La recherche lit le texte de tes ${bib.total.toLocaleString("fr-FR")} posts.`));
      const r = await chercher(mot.trim());
      if (moi !== tour) return;
      history.replaceState(null, "", adresse("chercher", mot.trim()));
      liste.replaceChildren(h("p.note", {}, bilan(r)),
        h("ol.derniers", {}, r.sujets.map((s) => h("li", {}, h("a", { href: adresse("ia", s.id) }, h("strong", {}, s.nom), h("small", {}, s.ligne), h("em", {}, "Sujet")))),
          r.recettes.map((x) => h("li", {}, h("a", { href: adresse("cuisine", x.moments[0], x.cat, x.code) }, h("strong", {}, x.titre), h("small", {}, `@${post(x.code).auteur}`), h("em", {}, "Recette")))),
          r.posts.map((p) => h("li", {}, h("a", { href: adresse("post", p.code) }, h("span.debut", { dir: "auto" }, debut(p.code, 120)), h("small", {}, `@${p.auteur}, ${jour(p.date)}`))))));
    };
    const champ = h("input", { type: "search", id: "mot", value: q, autocomplete: "off", placeholder: "Un plat, un outil, un compte", oninput: (e) => { clearTimeout(attente); attente = setTimeout(() => lancer(e.target.value), 180); } });
    lancer(q);
    queueMicrotask(() => champ.focus());
    return h("article.seul.recherche", {}, h("label", { for: "mot" }, "Chercher"), champ, liste);
  },
};

const menu = h("nav.menu", { "aria-label": "Menu" });
document.body.prepend(menu);
surNavigation(([type = "accueil", ...reste]) => {
  const bon = type === "ia" ? sujet(reste[0]) : type === "cuisine" ? MOMENTS[reste[0]] && (!reste[1] || CATS[reste[1]]) && (!reste[2] || recette(reste[2])) : type === "post" ? post(reste[0]) : ECRANS[type];
  const ecran = bon ? type : "accueil";
  menu.replaceChildren(...[["#/", "Accueil", ecran === "accueil"], [adresse("cuisine", "s"), "Cuisine", ecran === "cuisine"], [adresse("derniers"), "Derniers enregistrés", ecran === "derniers"], [adresse("chercher"), "Chercher", ecran === "chercher"]].map(([href, nom, ici]) => h("a", { href, "aria-current": ici ? "page" : null }, nom)));
  vue.className = ecran;
  vue.replaceChildren(...[ECRANS[ecran](reste)].flat());
  scrollTo(0, 0);
});
addEventListener("keydown", (e) => { if (e.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); location.hash = adresse("chercher"); } });

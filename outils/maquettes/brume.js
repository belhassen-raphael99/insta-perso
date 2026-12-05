import { CATS, MOMENTS, adresse, apercu, bib, bilan, boutonCopier, calme, catsDe, chercher, comptes, debut, dernier, doubles, h, jour, lienPost, motAMot, parFraicheur, pluriel, post, prochainVendredi, rangement, recette, recettes, sujet, surNavigation } from "./commun.js";
import { credit, photo } from "./photos.js";
import { rubans, teintes } from "./rubans.js";

const vue = document.getElementById("vue");
const frais = parFraicheur();
const NS = "http://www.w3.org/2000/svg";
const icone = (d) => { const s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", d); s.append(p); return s; };
const ICONES = {
  accueil: "M4 11l8-7 8 7v8a1.5 1.5 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 19z",
  ia: "M4 5c8 0 5 7 16 7M4 12h16M4 19c8 0 5-7 16-7",
  cuisine: "M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  derniers: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.500 2",
  chercher: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l4.500 4.500",
  fermer: "M6 6l12 12M18 6L6 18",
};
const pastille = (s) => h("i.pastille", { "aria-hidden": "true", vars: s ? { "--de": `oklch(0.72 0.14 ${teintes(s)[0]})`, "--a": `oklch(0.8 0.12 ${teintes(s)[1]})` } : {} });
const etat = (c) => { const r = rangement(c); return r ? (r.meme ? `Doublon dans ${r.s.nom}` : `A rejoint ${r.s.nom}`) : "Pas encore rangé"; };
const ligneRecente = (c) => h("li", {}, h("a", { href: adresse("post", c) }, pastille(rangement(c)?.s), h("span.debut", { dir: "auto" }, debut(c, 90)), h("small", {}, etat(c))));
const ligneSujet = (s) => h("li", {}, h("a", { href: adresse("ia", s.id) }, pastille(s), h("strong", {}, s.nom), h("small", {}, pluriel(s.sources.length, "post"))));
const actions = (code) => h("div.actions", {}, lienPost(code), boutonCopier(post(code).texte, "Copier le texte"));

/* ---------- Le graphique : une barre par mois ---------- */
function graphique() {
  const haut = Math.max(...bib.mois.map(([, n]) => n)), nom = (m, f) => new Date(`${m}-15`).toLocaleDateString("fr-FR", f);
  const enCours = new Date().toISOString().slice(0, 7);
  return h("div.barres", { role: "list" }, bib.mois.map(([m, n]) => h("div.mois", { role: "listitem", tabindex: "0", "aria-label": `${nom(m, { month: "long", year: "numeric" })} : ${pluriel(n, "post")}${m === enCours ? ", mois en cours" : ""}` },
    h("div.colonne", { "aria-hidden": "true" }, h(`div.barre${m === enCours ? ".en-cours" : ""}${n === haut ? ".haute" : ""}`, { vars: { "--h": `${(n / haut) * 100}%` } }, h("b", {}, n === haut ? n : "")),
      h("span.bulle", { vars: { "--h": `${(n / haut) * 100}%` } }, h("strong", {}, pluriel(n, "post")), ` ${m === enCours ? "depuis le 1er" : `en ${nom(m, { month: "long" })}`}`)),
    h("span.nom", { "aria-hidden": "true" }, nom(m, { month: "short" }).replace(".", "").slice(0, 4)))));
}

/* ---------- À essayer : une phrase à copier ---------- */
function essai() {
  let i = 0;
  const boite = h("div.essai");
  const montrer = () => boite.replaceChildren(h("p.phrase", {}, frais[i].essayer), h("div.actions", {}, boutonCopier(frais[i].essayer, "Copier"), h("button", { type: "button", onclick: () => { i = (i + 1) % frais.length; montrer(); boite.querySelectorAll("button")[1].focus(); } }, "Une autre")), h("a.de", { href: adresse("ia", frais[i].id) }, frais[i].nom));
  montrer();
  return boite;
}

/* ---------- Le tableau de bord ---------- */
function bord() {
  const s = frais[0], x = [...s.sources].sort((a, b) => post(b.code).date.localeCompare(post(a.code).date))[0];
  return [
    h("div.brouillard", { "aria-hidden": "true" }, rubans(s, { clair: true, brins: 12, force: 2.2, noeud: 1.1 })),
    h("header", {}, h("h1", {}, new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })), h("a.champ", { href: adresse("chercher") }, icone(ICONES.chercher), `Chercher dans ${bib.total.toLocaleString("fr-FR")} posts`)),
    h("div.grille", {},
      h("a.tuile.une", { href: adresse("ia", s.id) }, h("div.halo", { "aria-hidden": "true" }, rubans(s, { clair: true, brins: 12, centre: 0.3, noeud: 0.86, force: 1.8 })), rubans(s, { clair: true, brins: 46, centre: 0.3, noeud: 0.86 }), h("div.bas", {}, h("h2", {}, s.nom), h("p", {}, s.ligne), h("small", {}, `@${post(x.code).auteur} s'est ajouté le ${jour(post(x.code).date)}. ${pluriel(s.sources.length, "post")}, une seule explication.`))),
      h("section.tuile.sujets", {}, h("h2", {}, h("a", { href: adresse("ia") }, "IA et code")), h("ul", {}, frais.slice(1).map(ligneSujet))),
      h("section.tuile.shabbat", {}, photo("s", { clair: true, l: 900, h: 1000 }), h("a.plaque", { href: adresse("cuisine", "s") }, h("h2", {}, "Shabbat"), h("p", {}, prochainVendredi())),
        h("ul.verre", {}, catsDe("s").slice(0, 4).map(([c, n]) => h("li", {}, h("a", { href: adresse("cuisine", "s", c) }, h("span", {}, CATS[c]), h("small", {}, n)))))),
      h("section.tuile.recents", {}, h("h2", {}, h("a", { href: adresse("derniers") }, "Derniers enregistrés")), h("ul", {}, bib.recents.slice(0, 4).map(ligneRecente))),
      h("section.tuile.rythme", {}, h("h2", {}, "Ce que tu gardes, mois par mois"), graphique()),
      h("section.tuile.essayer", {}, h("h2", {}, "À essayer"), essai())),
  ];
}

/* ---------- Le panneau : chaque contenu a son adresse ---------- */
const moments = (m) => h("nav.moments", { "aria-label": "Occasions" }, Object.entries(MOMENTS).map(([k, nom]) => h("a", { href: adresse("cuisine", k), "aria-current": k === m ? "page" : null }, nom)));
const retour = (href, nom) => h("a.retour", { href }, nom);
const PANNEAUX = {
  ia([id]) {
    if (!id) return [h("h1", {}, "IA et code"), h("p.ligne", {}, "Chaque sujet réunit tous les comptes qui en parlent."), h("ul.cartes", {}, frais.map((s) => h("li", {}, h("a", { href: adresse("ia", s.id) }, h("div.image", {}, rubans(s, { clair: true, brins: 14 })), h("strong", {}, s.nom), h("small", {}, `${pluriel(s.sources.length, "post")}, le dernier le ${jour(dernier(s))}`)))))];
    const s = sujet(id), image = rubans(s, { clair: true, brins: 30, centre: 0.5, noeud: 0.86 });
    return [h("div.bandeau", {}, image), retour(adresse("ia"), "IA et code"), h("h1", {}, s.nom), h("p.ligne", {}, s.ligne), h("div.explication", {}, s.explication.map((t) => h("p", {}, t))), s.desaccord && h("p.savoir", {}, h("strong", {}, "À savoir. "), s.desaccord),
      h("div.bloc", {}, h("h2", {}, "À essayer"), h("p", {}, s.essayer), boutonCopier(s.essayer, "Copier la phrase")),
      h("h2", {}, comptes(s) > 1 ? `Ce que les ${comptes(s)} comptes ajoutent` : "D'où ça vient"),
      h("div.sources", {}, s.sources.map((x, i) => h("details", { onpointerenter: () => image.allumer(i), onpointerleave: () => image.allumer(null) }, h("summary", {}, h("strong", {}, `@${post(x.code).auteur}`), h("time", {}, jour(post(x.code).date)), h("span", {}, x.meme && h("em", {}, `Comme @${post(x.meme).auteur}. `), x.apport)), h("div.dedans", {}, motAMot(x.code), actions(x.code), apercu(x.code))))),
      h("p.note", {}, "Écrit à partir de tes posts seulement, rien n'a été vérifié ailleurs.", s.installe && " Déjà sur ton Mac.")];
  },
  cuisine([m, c, code]) {
    if (!c) return [h("div.bandeau.photo-haut", {}, photo(m, { clair: true, l: 1500 }), credit(m, true)), moments(m), h("h1", {}, MOMENTS[m]), m === "s" && h("p.ligne", {}, `Prochain : ${prochainVendredi()} au soir.`),
      h("ul.cartes", {}, catsDe(m).map(([k, n]) => h("li", {}, h("a", { href: adresse("cuisine", m, k) }, h("div.image", {}, photo(k, { clair: true, l: 520, h: 360 })), h("strong", {}, CATS[k]), h("small", {}, pluriel(n, k === "menu" ? "menu" : "recette"))))))];
    const haut = h("div.bandeau.photo-haut", {}, photo(c, { clair: true, l: 1500 }), credit(c, true));
    if (!code) return [haut, retour(adresse("cuisine", m), MOMENTS[m]), h("h1", {}, CATS[c]), h("ul.recettes", {}, recettes(m, c).map((r) => h("li", {}, h("a", { href: adresse("cuisine", m, c, r.code) }, h("strong", {}, r.titre), h("small", {}, `@${post(r.code).auteur}`, !r.ecrit && ", recette dans les images")))))];
    const r = recette(code);
    return [haut, retour(adresse("cuisine", m, c), CATS[c]), h("h1", {}, r.titre), h("p.ligne", {}, `@${post(code).auteur}, ${jour(post(code).date)}`), actions(code), apercu(code),
      !r.ecrit && h("p.savoir", {}, h("strong", {}, "La recette est dans les images. "), "Le texte du post ne la contient pas."), doubles(code).length > 0 && h("p.savoir", {}, "Doublon retiré : tu avais gardé ce post deux fois."), h("div.bloc", {}, h("h2", {}, "Mot à mot"), motAMot(code))];
  },
  derniers: () => [h("h1", {}, "Derniers enregistrés"), h("p.ligne", {}, "Tes 40 derniers posts IA. Ceux qui parlent d'un sujet connu le rejoignent."), h("ul.longue", {}, bib.recents.map(ligneRecente))],
  post([code]) {
    const r = rangement(code);
    return [r && h("div.bandeau", {}, rubans(r.s, { clair: true, brins: 26 })), retour(adresse("derniers"), "Derniers enregistrés"), h("h1", {}, `@${post(code).auteur}`), h("p.ligne", {}, jour(post(code).date), r && [", dans ", h("a", { href: adresse("ia", r.s.id) }, r.s.nom)]), actions(code), apercu(code), h("div.bloc", {}, motAMot(code))];
  },
  chercher([q = ""]) {
    const liste = h("div", { "aria-live": "polite" });
    let tour = 0, attente;
    const lancer = async (mot) => {
      const moi = ++tour;
      if (mot.trim().length < 2) return liste.replaceChildren(h("p.note", {}, "Un mot en français, en hébreu ou en anglais."));
      const r = await chercher(mot.trim());
      if (moi !== tour) return;
      history.replaceState(null, "", adresse("chercher", mot.trim()));
      liste.replaceChildren(h("p.note", {}, bilan(r)), h("ul.longue", {}, r.sujets.map(ligneSujet), r.recettes.map((x) => h("li", {}, h("a", { href: adresse("cuisine", x.moments[0], x.cat, x.code) }, pastille(), h("strong", {}, x.titre), h("small", {}, "Recette")))),
        r.posts.map((p) => h("li", {}, h("a", { href: adresse("post", p.code) }, pastille(rangement(p.code)?.s), h("span.debut", { dir: "auto" }, debut(p.code, 90)), h("small", {}, `@${p.auteur}, ${jour(p.date)}`))))));
    };
    const champ = h("input", { type: "search", id: "mot", value: q, autocomplete: "off", placeholder: "Un plat, un outil, un compte", oninput: (e) => { clearTimeout(attente); attente = setTimeout(() => lancer(e.target.value), 180); } });
    lancer(q);
    setTimeout(() => champ.focus());
    return [h("label", { for: "mot" }, "Chercher"), champ, liste];
  },
};

/* ---------- Le quai en bas, le panneau à droite ---------- */
const quai = h("nav.quai", { "aria-label": "Menu" }), voile = h("a.voile", { href: "#/", tabindex: "-1", "aria-hidden": "true" }), panneau = h("aside.panneau", { tabindex: "-1", "aria-label": "Détail" });
document.body.append(voile, panneau, quai);
vue.replaceChildren(...bord());
surNavigation(([type, ...reste]) => {
  const bon = type === "ia" ? !reste[0] || sujet(reste[0]) : type === "cuisine" ? MOMENTS[reste[0]] && (!reste[1] || CATS[reste[1]]) && (!reste[2] || recette(reste[2])) : type === "post" ? post(reste[0]) : PANNEAUX[type];
  const ouvert = Boolean(bon), avant = document.body.classList.contains("ouvert");
  document.body.classList.toggle("ouvert", ouvert);
  vue.inert = ouvert;
  panneau.inert = !ouvert;
  quai.replaceChildren(...[["accueil", "#/", "Accueil"], ["ia", adresse("ia"), "IA"], ["cuisine", adresse("cuisine", "s"), "Cuisine"], ["derniers", adresse("derniers"), "Derniers"], ["chercher", adresse("chercher"), "Chercher"]].map(([k, href, nom]) => h("a", { href, "aria-current": (ouvert ? type : "accueil") === k ? "page" : null }, icone(ICONES[k]), nom)));
  if (!ouvert) return;
  const contenu = h("div.contenu", {}, PANNEAUX[type](reste));
  panneau.replaceChildren(h("a.fermer", { href: "#/", "aria-label": "Fermer" }, icone(ICONES.fermer)), contenu);
  panneau.scrollTop = 0;
  panneau.focus({ preventScroll: true });
  if (avant && !calme.matches && !document.hidden) contenu.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
});
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && document.body.classList.contains("ouvert")) location.hash = "#/";
  if (e.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); location.hash = adresse("chercher"); }
});

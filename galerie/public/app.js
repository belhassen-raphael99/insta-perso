// La Galerie : un mur de couvertures qui se remplit en descendant, et un livre ouvert par fiche. Chaque écran a son adresse.
import { livrePost, livreRecette, livreSeance, livreSujet, livreVeille, photoDe } from "./couvertures.js";
import { CATS, ETATS, FAMILLES, GENRES, MOMENTS, SPORT, adresse, allerChercher, apercu, bib, boutonCopier, calme, chemin, chercher, chose, choses, comptes, doubles, h, jour, lienPost, lister, motAMot, pluriel, post, recette, recettes, seance, seances, sujet, sujets, theme, veille } from "./outils.js";
import { ANNEAUX, credit, photo } from "./photos.js";
import { pageCoach, seanceCoach } from "./coach.js";

const vue = document.getElementById("vue");

/* ---------- Ce qu'on pose sur le mur ---------- */
const surMur = (cle, href, livre) => ({ cle, href, livre });
const deSujet = (s) => surMur(`sujet-${s.id}`, adresse("sujet", s.id), () => livreSujet(s));
const deRecette = (r) => surMur(`recette-${r.code}`, adresse("recette", r.code), () => livreRecette(r));
const deSeance = (s) => surMur(`seance-${s.code}`, adresse("seance", s.code), () => livreSeance(s));
const deChose = (f) => surMur(`chose-${f.id}`, adresse("chose", f.id), () => livreVeille(f));
/** Un post déjà écrit en recette ou en séance garde cette couverture partout. */
const dePost = (p) => (p.recette && deRecette(recette(recette(p.code).double ?? p.code))) || (p.seance && deSeance(seance(seance(p.code).double ?? p.code))) || surMur(`post-${p.code}`, adresse("post", p.code), () => livrePost(p));
const desPosts = (filtre) => async (page) => { const r = await lister(filtre, page); return { liste: r.posts.map(dePost), suite: r.suite }; };

/** Une catégorie après l'autre : deux plats voisins ne se ressemblent pas. */
function alterner(piles) {
  const restes = piles.map((p) => [...p]), mele = [];
  while (restes.some((p) => p.length)) for (const p of restes) if (p.length) mele.push(p.shift());
  return mele;
}
const platsDe = (moment, cat) => alterner(Object.keys(CATS).filter((c) => !cat || c === cat).map((c) => recettes(moment, c))).map(deRecette);
function toutMeler() {
  const shabbat = platsDe("s"), vus = new Set(shabbat.map((x) => x.cle));
  const files = { i: sujets().map(deSujet), c: [...shabbat, ...platsDe().filter((x) => !vus.has(x.cle))], s: [...seances("abdos"), ...seances().filter((x) => !x.rayons.includes("abdos"))].map(deSeance) }, mele = [];
  while (Object.values(files).some((f) => f.length)) for (const k of "icicicsc") if (files[k].length) mele.push(files[k].shift());
  return mele;
}

/* ---------- Les rayons ---------- */
const lien = (nom, href, ici, nombre) => h("a", { href, "aria-current": ici ? "page" : null }, nom, nombre !== undefined && h("small", {}, nombre.toLocaleString("fr-FR")));
const RAYONS = { tout: "Tout", ia: "IA et code", ...(veille && { veille: "Ma veille IA" }), cuisine: "Cuisine", sport: "Sport", themes: "Tous les thèmes", derniers: "Derniers enregistrés" };
const POUR_ETAT = {
  aEssayer: "Bon pour ton travail et pas encore chez toi. Vérifié en ligne quand il existe une page officielle.",
  peutEtre: "Peut te servir, sans être au cœur de ton travail. Vérifié en ligne quand il existe une page officielle.",
  deja: "Tu l’as déjà, ou c’est inclus dans Claude Code.",
  depasse: "Fermé, abandonné, remplacé, ou introuvable sur le web.",
  pasPourToi: "Sans rapport avec ton travail.",
};

/** Ce que montre le mur pour une adresse : titre, rangées de liens, couvertures, et la suite si le serveur en a. */
function ecran([type = "tout", a = "", b = ""]) {
  if (type === "ia") {
    const f = FAMILLES.includes(a) ? a : "";
    return { rayon: "ia", titre: f || RAYONS.ia, rangs: [[lien("Tout", adresse("ia"), !f, bib.sujets.length), ...FAMILLES.map((x) => lien(x, adresse("ia", x), x === f, sujets(x).length))]], liste: sujets(f).map(deSujet) };
  }
  if (type === "veille" && veille) {
    const e = ETATS[a] ? a : "aEssayer", g = GENRES[b] ? b : "", genres = Object.keys(GENRES).filter((x) => choses(e, x).length);
    return {
      rayon: "veille", titre: g ? `${GENRES[g][1]}, ${ETATS[e].toLowerCase()}` : `${RAYONS.veille}, ${ETATS[e].toLowerCase()}`, liste: choses(e, g).map(deChose),
      bilan: `${POUR_ETAT[e]} Rien ne s’installe sans ton accord.`, vide: "Rien de ce genre ici.",
      rangs: [Object.entries(ETATS).map(([k, nom]) => lien(nom, adresse("veille", k), k === e, choses(k).length)),
        [lien("Tout", adresse("veille", e), !g, choses(e).length), ...genres.map((x) => lien(GENRES[x][1], adresse("veille", e, x), x === g, choses(e, x).length))]],
    };
  }
  if (type === "cuisine") {
    const m = MOMENTS[a] ? a : "", c = CATS[b] ? b : "", cats = Object.keys(CATS).filter((x) => recettes(m, x).length);
    return {
      rayon: "cuisine", titre: [c && CATS[c], m && MOMENTS[m]].filter(Boolean).join(", ") || RAYONS.cuisine, liste: platsDe(m, c), vide: "Aucune recette de ce genre pour cette occasion.",
      rangs: [[lien("Toutes", adresse("cuisine", c && "toutes", c), !m, recettes("", c).length), ...Object.entries(MOMENTS).map(([k, nom]) => lien(nom, adresse("cuisine", k, c), k === m, recettes(k, c).length))],
        [lien("Tous les plats", adresse("cuisine", m), !c), ...cats.map((x) => lien(CATS[x], adresse("cuisine", m || "toutes", x), x === c, recettes(m, x).length))]],
    };
  }
  if (type === "sport") {
    const k = SPORT[a] ? a : "", rangs = [[lien("Tout", adresse("sport"), !k, seances().length), ...Object.entries(SPORT).map(([x, nom]) => lien(nom, adresse("sport", x), x === k, seances(x).length)), seanceCoach && lien("Séance du coach", adresse("coach"))]];
    if (k !== "anneaux") return { rayon: "sport", titre: k ? SPORT[k] : RAYONS.sport, rangs, liste: (k ? seances(k) : [...seances("abdos"), ...seances().filter((s) => !s.rayons.includes("abdos"))]).map(deSeance) };
    const vraies = seances("anneaux"), possibles = seances("anneaux-possible");
    return {
      rayon: "sport", titre: SPORT.anneaux, rangs, liste: [...vraies, ...possibles].map(deSeance),
      avant: !vraies.length && h("section.avis", {}, h("div.image", {}, photo(ANNEAUX, { l: 900, h: 640 })), h("div", {},
        h("h2", {}, "Aucune vidéo d’anneaux dans ton Instagram."), h("p", {}, "Elles sont sans doute sur Facebook : elles viendront de ton export."),
        h("p", {}, `En attendant, voici ${pluriel(possibles.length, "séance")} de pompes, de tractions ou de dips que tu peux faire aux anneaux.`), credit(ANNEAUX))),
    };
  }
  if (type === "themes") {
    return {
      rayon: "themes", titre: RAYONS.themes, rangs: [], liste: [], vide: "",
      avant: h("nav.index", { "aria-label": RAYONS.themes }, [...bib.themes].sort((x, y) => y.nombre - x.nombre).map((t) => h("a", { href: adresse("theme", t.cle) }, h("strong", {}, t.nom), h("span", {}, t.nombre.toLocaleString("fr-FR")), h("small", {}, t.dedans)))),
    };
  }
  if (type === "theme" && theme(a)) {
    const t = theme(a);
    return {
      rayon: "themes", titre: b ? `${b}, ${t.nom}` : t.nom, liste: [], suite: desPosts({ theme: a, outil: b }),
      rangs: [[lien(t.nom, adresse("theme", a), !b, t.nombre), ...t.outils.map(([nom, n]) => lien(nom, adresse("theme", a, nom), nom === b, n)), b && !t.outils.some(([nom]) => nom === b) && lien(b, adresse("theme", a, b), true)]],
    };
  }
  if (type === "derniers") return { rayon: "derniers", titre: RAYONS.derniers, rangs: [], liste: [], suite: desPosts({ enregistres: 1 }), bilan: `${pluriel(bib.enregistres, "post")} enregistrés, le plus récent d’abord` };
  return { rayon: "tout", titre: RAYONS.tout, rangs: [], liste: toutMeler(), bilan: `${pluriel(bib.total, "post")} gardés sur Instagram, dans cette galerie` };
}

/** Le résultat d'une recherche : les fiches écrites d'abord, puis les posts, sans montrer deux fois la même couverture. */
async function trouver(mot) {
  const r = await chercher(mot), fiches = [...r.sujets.map(deSujet), ...r.choses.map(deChose), ...r.recettes.map(deRecette), ...r.sport.map(deSeance)];
  const suite = async (page) => { const x = page ? await chercher(mot, page) : r; return { liste: x.posts.map(dePost), suite: x.suite }; };
  const bilan = [r.sujets.length && pluriel(r.sujets.length, "sujet"), r.choses.length && `${pluriel(r.choses.length, "fiche")} de veille`, r.recettes.length && pluriel(r.recettes.length, "recette"), r.sport.length && pluriel(r.sport.length, "séance"), r.nombre && `${pluriel(r.nombre, "post")} en tout`].filter(Boolean).join(", ");
  return { titre: mot, rangs: [], liste: fiches, suite, bilan, vide: "Rien trouvé. Essaie un autre mot, ou en hébreu ou en anglais : beaucoup de posts sont dans ces langues." };
}

/* ---------- Le mur : des colonnes remplies une à une, l'ordre de lecture est gardé ---------- */
const mur = h("div.mur"), fond = h("div.fond", { "aria-hidden": "true" }), avant = h("div.avant"), compte = h("p.compte", { "aria-live": "polite" });
const LOT = 24;
let etat = { cle: null }, cols = [], hauteurs = [];
const nbColonnes = () => Math.max(2, Math.min(7, Math.floor((mur.clientWidth || innerWidth) / 226)));

function preparerColonnes() {
  cols = Array.from({ length: nbColonnes() }, () => h("div.colonne"));
  hauteurs = cols.map(() => 0);
  mur.replaceChildren(...cols);
}
const accrocher = (a) => {
  const i = hauteurs.indexOf(Math.min(...hauteurs));
  cols[i].append(a);
  hauteurs[i] += a.offsetHeight + 22;
};
function poser(e, cle) {
  etat = { cle, attente: [...e.liste], suite: e.suite, page: 0, poses: [], vus: new Set(), vide: e.vide ?? "Rien ici pour l’instant.", occupe: false };
  avant.replaceChildren(...[e.avant].filter(Boolean));
  compte.textContent = e.bilan ?? "";
  preparerColonnes();
  continuer();
}
/** Ajoute des couvertures tant que le bas du mur est proche de l'écran. */
async function continuer() {
  const moi = etat;
  if (moi.occupe) return;
  moi.occupe = true;
  try {
    while (moi === etat && mur.isConnected && fond.getBoundingClientRect().top < innerHeight + 1400) {
      if (!moi.attente.length && moi.suite) {
        const r = await moi.suite(moi.page++);
        moi.attente.push(...r.liste);
        if (!r.suite) moi.suite = null;
        if (moi !== etat) return;
      }
      if (!moi.attente.length && !moi.suite) break;
      for (const x of moi.attente.splice(0, LOT)) {
        if (moi.vus.has(x.cle)) continue;
        moi.vus.add(x.cle);
        const a = h("a.sur-mur", { href: x.href, "data-cle": x.cle }, x.livre());
        moi.poses.push(a);
        accrocher(a);
      }
      await new Promise((ok) => setTimeout(ok)); // laisse la page répondre entre deux lots
    }
    if (moi === etat && !moi.poses.length && !moi.attente.length && !moi.suite && moi.vide) compte.textContent = moi.vide;
  } catch {
    if (moi === etat) { compte.textContent = "La Galerie ne répond plus. Relance-la, puis recharge la page."; moi.suite = null; }
  } finally { moi.occupe = false; }
}
new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) continuer(); }, { rootMargin: "1200px 0px" }).observe(fond);
const ajuster = () => { if (mur.isConnected && etat.poses && nbColonnes() !== cols.length) { preparerColonnes(); etat.poses.forEach(accrocher); continuer(); } };
addEventListener("resize", ajuster);

/* ---------- L'accueil ---------- */
let attente, avantRecherche = "#/", dernierePage = "#/", hautDuMur = 0, tour = 0;
const champ = h("input", { id: "mot", type: "search", autocomplete: "off", spellcheck: "false", dir: "auto", placeholder: "Que cherches-tu ?", oninput: () => { clearTimeout(attente); attente = setTimeout(filtrer, 180); } });
const titre = h("h1.cache"), rayons = h("nav.rang.grand", { "aria-label": "Rayons" }), rangs = h("div.rangs");
const accueil = h("div.accueil", {}, h("header", {}, titre, h("label.cache", { for: "mot" }, "Chercher dans tous tes posts"), champ, rayons, rangs, compte), avant, mur, fond);

let habille = null; // l'adresse que l'en-tête décrit en ce moment
function habiller(e, cle) {
  habille = cle;
  titre.textContent = e.titre;
  document.title = e.rayon === "tout" ? "Galerie" : `${e.titre}, Galerie`;
  rayons.replaceChildren(...Object.entries(RAYONS).map(([k, nom]) => lien(nom, adresse(k === "tout" ? "" : k), k === e.rayon)));
  rangs.replaceChildren(...e.rangs.map((r) => h("nav.rang", { "aria-label": "Dans ce rayon" }, r)));
  // Sur téléphone une rangée défile de côté : le rayon ouvert doit être visible.
  for (const r of [rayons, ...rangs.children]) { const ici = r.querySelector("[aria-current]"); if (ici) r.scrollLeft = ici.offsetLeft - r.offsetLeft - (r.clientWidth - ici.offsetWidth) / 2; }
}
async function montrer(morceaux) {
  const cle = adresse(...morceaux), moi = ++tour;
  if (etat.cle === cle && habille === cle) return;
  if (morceaux[0] !== "chercher") {
    const e = ecran(morceaux);
    avantRecherche = cle;
    habiller(e, cle);
    if (etat.cle !== cle) poser(e, cle); else compte.textContent = e.bilan ?? "";
    return;
  }
  habiller({ titre: morceaux[1], rangs: [] }, cle);
  if (etat.cle === cle) return;
  try { const e = await trouver(morceaux[1]); if (moi === tour) poser(e, cle); } catch { if (moi === tour) compte.textContent = "La Galerie ne répond plus. Relance-la, puis recharge la page."; }
}
/** Pendant la frappe, l'adresse suit sans remplir l'historique. */
function filtrer() {
  const mot = champ.value.trim(), cible = mot.length < 2 ? avantRecherche : adresse("chercher", mot);
  history.replaceState(null, "", cible);
  montrer(chemin());
}

/* ---------- Un livre ouvert ---------- */
const actions = (code) => h("div.actions", {}, lienPost(code), post(code).texte && boutonCopier(post(code).texte, "Copier le texte"));
const garde = (p) => `${p.enregistre ? "enregistré" : "aimé"} le ${jour(p.date)}`;
const compteDe = (p) => h("a", { href: adresse("chercher", p.auteur), title: `Tous les posts de @${p.auteur}` }, `@${p.auteur}`);
const etagere = (nom, voisins) => voisins.length > 0 && [h("h2", {}, nom), h("div.etagere", {}, voisins.slice(0, 4).map((x) => h("a", { href: x.href }, x.livre())))];
const enListe = (liens) => liens.flatMap((l, i) => [i > 0 && ", ", l]);
/** Les voisins qui suivent dans la liste, en boucle : chaque fiche en propose d'autres. */
const apres = (liste, x) => { const i = liste.indexOf(x); return [...liste.slice(i + 1), ...liste.slice(0, Math.max(i, 0))]; };

function pageSujet(s) {
  const livre = livreSujet(s), image = livre.querySelector("canvas"), n = comptes(s);
  return { nom: s.nom, livre, page: [
    h("p.grande", {}, s.ligne), s.explication.map((t) => h("p.texte", {}, t)),
    s.desaccord && h("p.savoir", {}, h("strong", {}, "À savoir. "), s.desaccord),
    s.essayer && [h("h2", {}, "À essayer"), h("p", {}, s.essayer), h("div.actions", {}, boutonCopier(s.essayer, "Copier la phrase"))],
    h("h2", {}, n > 1 ? "Ce que chacun ajoute" : "D’où ça vient"),
    h("div.sources", {}, s.sources.map((x, i) => {
      const p = post(x.code), d = h("details", { onpointerenter: () => image.allumer(i), onpointerleave: () => image.allumer(null) },
        h("summary", {}, h("strong", {}, `@${p.auteur}`), h("time", { datetime: p.date }, jour(p.date)), h("span", {}, x.meme && h("em", {}, `Comme @${post(x.meme).auteur}. `), x.apport)));
      d.addEventListener("toggle", () => { if (d.open && d.children.length === 1) d.append(h("div.dedans", {}, motAMot(x.code), actions(x.code), apercu(x.code))); });
      return d;
    })),
    h("p.note", {}, "Écrit à partir de tes posts seulement : rien n’a été vérifié ailleurs.", s.installe && " Cet outil est déjà sur ton Mac."),
    etagere(`Aussi dans ${s.famille}`, apres(sujets(s.famille), s).map(deSujet)),
  ] };
}
/** Un lien écrit dans un post, avec ou sans https:// ; tout autre genre d'adresse est écarté. */
const enLien = (l) => (/^https?:\/\/\S+$/i.test(l) ? l : /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(l) ? `https://${l}` : null);
const liensSurs = (liens) => liens.map(enLien).filter(Boolean).map((l) => h("a", { href: l, target: "_blank", rel: "noopener noreferrer" }, l.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "")));
function pageChose(f) {
  const w = f.web, sujetsLies = [...new Set(f.posts.flatMap((c) => post(c)?.pages ?? []))].map(sujet).filter(Boolean);
  const dit = new Map(f.quoi.map((q) => [q.code, q.texte])), recents = [...f.posts].reverse();
  const verdict = {
    aEssayer: ["À essayer. ", f.pourquoi],
    peutEtre: ["Peut-être pour toi. ", f.pourquoi],
    deja: f.chezToi ? ["Déjà chez toi : ", f.chezToi, "."] : ["Déjà chez toi : inclus dans ", w?.inclusDans ?? "Claude Code", "."],
    depasse: [w?.existe === "non" ? "Fermé. " : w?.existe === "incertain" && w.etat === "inconnu" ? "Introuvable sur le web. " : "Dépassé. ",
      w?.remplacePar ? `Remplacé par ${w.remplacePar}.` : w?.inclusDans ? `Maintenant inclus dans ${w.inclusDans}.` : ""],
    pasPourToi: ["Pas pour toi. ", f.pourquoi ?? "Pas trié."],
  }[f.etat];
  const pasVerifie = f.chezToi ? "Pas vérifié en ligne : tu l’as déjà." : f.pourToi === "non" ? "Pas vérifié en ligne : pas pour toi."
    : ["technique", "prompt"].includes(f.genre) ? "Pas vérifié en ligne : une technique ou un prompt n’a pas de page officielle." : "Pas encore vérifié en ligne.";
  return { nom: f.nom, livre: livreVeille(f), page: [
    f.ce && h("p.grande", {}, f.ce),
    h("p.ligne", {}, `${GENRES[f.genre][0]}, dans ${pluriel(f.posts.length, "post")} de ${pluriel(f.comptes, "compte")}`, f.posts.length > 1 ? `, du ${jour(f.premiere)} au ${jour(f.derniere)}.` : `, le ${jour(f.premiere)}.`),
    h("p.savoir", {}, h("strong", {}, verdict[0]), verdict.slice(1)),
    f.proche && !f.chezToi && h("p.ligne", {}, `Proche de ce que tu as déjà : ${f.proche}.`),
    w ? [
      h("h2", {}, `Vérifié en ligne le ${jour(w.le)}`),
      h("p.texte", {}, w.note),
      h("p.ligne", {}, w.existe === "non" ? "N’existe plus sous ce nom." : w.existe === "incertain" ? "Pas de preuve qu’il existe encore." : "Existe toujours.",
        w.etat === "actuel" ? " Maintenu." : w.etat === "depasse" ? " Plus à jour." : w.etat === "integre" ? ` Intégré à ${w.inclusDans ?? "un autre produit"}.` : ""),
      w.source && h("p.ligne", {}, "Page officielle : ", liensSurs([w.source])),
      w.installation && ["aEssayer", "peutEtre"].includes(f.etat) && [h("h2", {}, "Pour l’avoir"), h("p", {}, w.installation),
        h("p.note", {}, "Lu sur le web, pas encore contrôlé. On l’installe ensemble, après avoir lu son code.")],
    ] : h("p.note", {}, pasVerifie),
    f.liens.length > 0 && [h("h2", {}, "Liens écrits dans tes posts"), h("p.ligne", {}, enListe(liensSurs(f.liens))), h("p.note", {}, "Écrits par les auteurs des posts : pas vérifiés.")],
    sujetsLies.length > 0 && h("p.savoir", {}, h("strong", {}, "Déjà expliqué avec d’autres posts : "), enListe(sujetsLies.map((s) => h("a", { href: adresse("sujet", s.id) }, s.nom))), "."),
    h("h2", {}, f.posts.length > 1 ? "Ce qu’en disent tes posts" : "D’où ça vient"),
    h("div.sources", {}, recents.map((code) => {
      const p = post(code);
      if (!p) return null;
      const d = h("details", {}, h("summary", {}, h("strong", {}, `@${p.auteur}`), h("time", { datetime: p.date }, jour(p.date)), h("span", {}, dit.get(code) ?? p.resume ?? "Pas de résumé.")));
      d.addEventListener("toggle", () => { if (d.open && d.children.length === 1) d.append(h("div.dedans", {}, motAMot(code), actions(code), apercu(code))); });
      return d;
    })),
    h("p.note", {}, "Tiré de tes posts par Claude", w ? ", puis vérifié sur le web." : ".", " Rien n’est installé sans ton accord."),
    etagere(`Autres ${GENRES[f.genre][1].toLowerCase()}, ${ETATS[f.etat].toLowerCase()}`, apres(choses(f.etat, f.genre), f).map(deChose)),
  ] };
}
function pageRecette(r) {
  const p = post(r.code), ph = photoDe(r.code);
  return { nom: r.titre, livre: livreRecette(r), sous: ph && credit(ph), page: [
    h("p.grande", {}, CATS[r.cat], ", par ", compteDe(p)), h("p.ligne", {}, r.moments.length > 0 && ["Pour ", enListe(r.moments.map((m) => h("a", { href: adresse("cuisine", m) }, MOMENTS[m]))), ". "], `Post ${garde(p)}.`),
    actions(r.code), apercu(r.code),
    !r.ecrit && h("p.savoir", {}, h("strong", {}, "La recette est dans la vidéo ou les images. "), "Le texte du post ne la contient pas."),
    doubles(r.code) > 0 && h("p.note", {}, "Tu avais gardé cette recette deux fois. Une seule est montrée."),
    h("h2", {}, "Mot à mot"), motAMot(r.code),
    etagere(CATS[r.cat], apres(recettes("", r.cat), r).map(deRecette)),
  ] };
}
function pageSeance(s) {
  const p = post(s.code), ph = photoDe(s.code), rayon = s.rayons.includes("abdos") ? "abdos" : s.rayons.length ? "anneaux" : "autres";
  return { nom: s.titre, livre: livreSeance(s), sous: ph && credit(ph), page: [
    h("p.grande", {}, rayon === "anneaux" ? "Exercices" : SPORT[rayon], ", par ", compteDe(p)), h("p.ligne", {}, `Post ${garde(p)}.`),
    actions(s.code), apercu(s.code),
    s.rayons.includes("anneaux-possible") && h("p.savoir", {}, h("strong", {}, "Faisable aux anneaux. "), "Ce post ne montre pas d’anneaux, mais ses exercices peuvent s’y faire."),
    !s.ecrit && h("p.savoir", {}, h("strong", {}, "Les exercices sont dans la vidéo. "), "Le texte du post ne les donne pas."),
    doubles(s.code) > 0 && h("p.note", {}, "Tu avais gardé cette séance deux fois. Une seule est montrée."),
    h("h2", {}, "Mot à mot"), motAMot(s.code),
    etagere("Dans le même rayon", apres(seances(rayon === "anneaux" ? "anneaux-possible" : rayon), s).map(deSeance)),
  ] };
}
function pagePost(p) {
  const t = theme(p.theme), pages = p.pages.map(sujet);
  return { nom: p.resume ?? `Post de @${p.auteur}`, livre: livrePost(p), page: [
    h("p.grande", {}, "Par ", compteDe(p)), h("p.ligne", {}, `Post ${garde(p)}`, t && [", dans ", h("a", { href: adresse("theme", p.theme) }, t.nom)], "."),
    pages.length > 0 && h("p.savoir", {}, h("strong", {}, "Déjà expliqué avec d’autres posts : "), enListe(pages.map((s) => h("a", { href: adresse("sujet", s.id) }, s.nom))), "."),
    actions(p.code), apercu(p.code),
    p.outil && h("p.ligne", {}, h("a", { href: adresse("theme", p.theme, p.outil) }, `Tous tes posts sur ${p.outil}`)),
    h("h2", {}, "Mot à mot"), motAMot(p.code),
  ] };
}
/** Rend la fiche d'une adresse, ou null si l'adresse parle du mur. */
async function fiche([type, id]) {
  if (type === "sujet") return sujet(id) && pageSujet(sujet(id));
  if (type === "recette") return recette(id) && pageRecette(recette(id));
  if (type === "seance") return seance(id) && pageSeance(seance(id));
  if (type === "chose") { const f = await chose(id ?? "").catch(() => undefined); return f && pageChose(f); }
  if (type === "coach") return seanceCoach && pageCoach();
  if (type === "post") { const p = post(id) ?? (await allerChercher(id ?? "")); return p && pagePost(p); }
  return null;
}

/* ---------- Aller d'un écran à l'autre ---------- */
let dernierLivre = null, navigation = 0, glisse = null;
async function naviguer() {
  const morceaux = chemin(), moi = ++navigation, f = await fiche(morceaux);
  if (moi !== navigation) return;
  clearTimeout(attente);
  const duMur = vue.firstChild === accueil;
  if (f && duMur) dernierePage = etat.cle ?? "#/";
  const cle = f ? `${morceaux[0]}-${morceaux[1]}` : dernierLivre;
  const dessiner = () => {
    if (f) {
      vue.replaceChildren(h("article.ouvert", {}, h("div.gauche", {}, h("a.retour", { href: dernierePage }, "Retour au mur"), f.livre, f.sous), h("div.page", {}, h("h1.cache", {}, f.nom), f.page)));
      document.title = `${f.nom}, Galerie`;
      scrollTo(0, 0);
      return;
    }
    if (!duMur) vue.replaceChildren(accueil);
    champ.value = morceaux[0] === "chercher" ? morceaux[1] ?? "" : "";
    const meme = etat.cle === adresse(...morceaux), haut = meme ? hautDuMur : 0;
    if (morceaux[0] === "chercher" && !morceaux[1]) morceaux.length = 0;
    montrer(morceaux);
    if (meme) { ajuster(); document.title = titre.textContent === RAYONS.tout ? "Galerie" : `${titre.textContent}, Galerie`; }
    scrollTo(0, haut);
    continuer();
  };
  // La couverture cliquée glisse à gauche, et revient à sa place.
  const marquer = () => {
    const e = vue.querySelector(".gauche > .livre") ?? (cle && etat.poses?.find((a) => a.dataset.cle === cle)?.firstChild);
    if (e && vue.contains(e)) e.style.viewTransitionName = "couverture";
    return e;
  };
  if (!document.startViewTransition || calme.matches || document.hidden || navigation === 1 || (!f && duMur)) dessiner();
  else {
    const ancien = marquer(), t = document.startViewTransition(() => { if (ancien) ancien.style.viewTransitionName = ""; dessiner(); marquer(); });
    glisse = t;
    t.ready.catch(() => {}); // fenêtre cachée en plein passage : l'écran change sans glisser
    t.finished.catch(() => {}).finally(() => { if (glisse === t) glisse = null; document.querySelectorAll(".livre").forEach((l) => { l.style.viewTransitionName = ""; }); });
  }
  if (f) dernierLivre = cle;
}
addEventListener("hashchange", naviguer);
// Défiler, toucher ou cliquer pendant le glissement le coupe. Le navigateur envoie alors ce clic dans le vide : on le rend au lien visé.
for (const geste of ["wheel", "touchstart", "pointerdown"]) addEventListener(geste, () => glisse?.skipTransition(), { passive: true, capture: true });
addEventListener("click", (e) => { if (e.target === document.documentElement) document.elementFromPoint(e.clientX, e.clientY)?.closest("a, button, summary")?.click(); });
addEventListener("scroll", () => { if (vue.firstChild === accueil) hautDuMur = scrollY; }, { passive: true });
addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === "Escape" && vue.firstChild !== accueil) location.hash = dernierePage;
  if (e.key === "/" && vue.firstChild === accueil && document.activeElement !== champ) { e.preventDefault(); champ.focus(); scrollTo(0, 0); }
});
history.scrollRestoration = "manual";
naviguer();

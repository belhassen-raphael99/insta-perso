// Les données en mémoire et les petites pièces partagées. Aucun texte de post n'est jamais interprété comme du HTML.
const demander = async (adresse) => {
  const r = await fetch(adresse);
  if (!r.ok) throw new Error(`${adresse} : ${r.status}`);
  return r.json();
};
export const bib = await demander("/api/bibliotheque.json");
/** La veille IA n'existe que sur le Mac : en ligne, on ne la demande même pas. */
const surLeMac = ["localhost", "127.0.0.1"].includes(location.hostname);
export const veille = surLeMac ? await demander("/api/veille.json").catch(() => null) : null;

/** Typographie française de nos propres textes (jamais des légendes) : espace insécable avant : ; ! ? et apostrophe courbe. */
const soigner = (t) => t && t.replace(/([\p{L}\d)»]) ?([:;!?])(?=\s|$)/gu, "$1\u00a0$2").replace(/ »/g, "\u00a0»").replace(/« /g, "«\u00a0").replace(/(\p{L})'(?=\p{L})/gu, "$1\u2019");
for (const x of [...bib.recettes, ...bib.sport]) x.titre = soigner(x.titre);
for (const s of bib.sujets) {
  for (const k of ["nom", "ligne", "desaccord"]) s[k] = soigner(s[k]); // « essayer » reste tel quel : on le copie pour le coller ailleurs
  s.explication = s.explication.map(soigner);
  for (const x of s.sources) x.apport = soigner(x.apport);
}
for (const p of Object.values(bib.posts)) p.resume = soigner(p.resume);
for (const f of veille ?? []) {
  for (const k of ["ce", "pourquoi"]) f[k] = soigner(f[k]);
  if (f.web) for (const k of ["note", "remplacePar", "inclusDans"]) f.web[k] = soigner(f.web[k]);
}

export const CATS = {
  salade: "Salades et entrées", poisson: "Poissons", viande: "Viandes", poulet: "Poulet", legume: "Riz, pâtes et légumes",
  pain: "Hallot et pains", sauce: "Sauces et marinades", sucre: "Desserts et douceurs", menu: "Menus complets",
};
export const MOMENTS = { s: "Shabbat", r: "Roch Hachana", p: "Pessah", e: "Goûters et école", q: "Tous les jours" };
export const SPORT = { abdos: "Abdos", anneaux: "Anneaux de gymnastique", autres: "Autres exercices" };
export const ETATS = { aEssayer: "À essayer", peutEtre: "Peut-être", deja: "Déjà chez toi", depasse: "Dépassé ou introuvable", pasPourToi: "Pas pour toi" };
/** [une, plusieurs] */
export const GENRES = {
  skill: ["Skill", "Skills"], plugin: ["Plugin", "Plugins"], mcp: ["Connecteur MCP", "Connecteurs MCP"], outil: ["Outil", "Outils"],
  modele: ["Modèle", "Modèles"], technique: ["Technique", "Techniques"], depot: ["Dépôt de code", "Dépôts de code"], prompt: ["Prompt", "Prompts"],
};

/* ---------- Retrouver ---------- */
const parId = (liste, cle) => new Map(liste.map((x) => [x[cle], x]));
const SUJETS = parId(bib.sujets, "id"), RECETTES = parId(bib.recettes, "code"), SEANCES = parId(bib.sport, "code"), THEMES = parId(bib.themes, "cle");
export const sujet = (id) => SUJETS.get(id), recette = (code) => RECETTES.get(code), seance = (code) => SEANCES.get(code), theme = (cle) => THEMES.get(cle);
export const post = (code) => (Object.hasOwn(bib.posts, code) ? bib.posts[code] : undefined);
const retenir = (r) => ({ ...r, posts: r.posts.map((p) => (bib.posts[p.code] ??= { ...p, resume: soigner(p.resume) })) });
const CHOSES = new Map((veille ?? []).map((f) => [f.id, f]));
/** Une fiche de la veille, avec ce que chacun de ses posts en dit et les posts eux-mêmes en mémoire. */
export async function chose(id) {
  const f = CHOSES.get(id);
  if (!f) return undefined;
  if (!f.quoi) {
    const r = await demander(`/api/veille.json?id=${encodeURIComponent(id)}`);
    retenir({ posts: r.cartes });
    f.quoi = r.fiche.quoi.map((q) => ({ ...q, texte: soigner(q.texte) }));
  }
  return f;
}
/** Un post qui n'est pas encore en mémoire (lien direct vers sa fiche). */
export const allerChercher = async (code) => { try { retenir({ posts: [await demander(`/api/post.json?code=${encodeURIComponent(code)}`)] }); } catch { /* post inconnu */ } return post(code); };

const dernier = new Map(bib.sujets.map((s) => [s.id, s.sources.map((x) => post(x.code).date).sort().at(-1)]));
/** Les sujets d'une famille (ou tous), celui qui a bougé en dernier d'abord. */
export const sujets = (famille) => bib.sujets.filter((s) => !famille || s.famille === famille).sort((a, b) => dernier.get(b.id).localeCompare(dernier.get(a.id)));
export const FAMILLES = [...new Set(bib.sujets.map((s) => s.famille))].sort((a, b) => sujets(b).length - sujets(a).length);
export const comptes = (s) => new Set(s.sources.map((x) => post(x.code).auteur)).size;
const recent = (a, b) => b.ecrit - a.ecrit || post(b.code).date.localeCompare(post(a.code).date);
export const recettes = (moment, cat) => bib.recettes.filter((r) => !r.double && (!moment || r.moments.includes(moment)) && (!cat || r.cat === cat)).sort(recent);
export const seances = (rayon) => bib.sport.filter((s) => !s.double && (!rayon || (rayon === "autres" ? !s.rayons.length : s.rayons.includes(rayon)))).sort(recent);
export const doubles = (code) => [...bib.recettes, ...bib.sport].filter((x) => x.double === code).length;
export const choses = (etat, genre) => (veille ?? []).filter((f) => (!etat || f.etat === etat) && (!genre || f.genre === genre));

/* ---------- Chercher ---------- */
export const plat = (t) => t.normalize("NFD").replace(/[\u0300-\u036f\u0591-\u05bd\u05bf-\u05c7\u200e\u200f\u2066-\u2069]/g, "").toLowerCase().replace(/[\u2019\u05f3]/g, "'");
const FOIN = {
  sujets: bib.sujets.map((s) => [s, plat(s.nom), plat(`${s.famille} ${s.ligne} ${s.explication.join(" ")}`)]),
  recettes: bib.recettes.filter((r) => !r.double).map((r) => [r, plat(`${r.titre} ${CATS[r.cat]} ${r.moments.map((m) => MOMENTS[m]).join(" ")}`), ""]),
  sport: bib.sport.filter((s) => !s.double).map((s) => [s, plat(`${s.titre} ${s.rayons.includes("abdos") ? "abdos" : ""} ${s.rayons.some((r) => r.startsWith("anneaux")) ? "anneaux" : ""} sport`), ""]),
  choses: (veille ?? []).map((f) => [f, plat(f.nom), plat(`${GENRES[f.genre][0]} ${f.ce ?? ""}`)]),
};
/** D'abord l'expression exacte dans le titre, puis tous les mots dans le titre, puis dans l'explication. */
const dans = (liste, mots) => {
  const tous = (t) => mots.every((m) => t.includes(m)), rang = ([, titre, texte]) => (titre.includes(mots.join(" ")) ? 0 : tous(titre) ? 1 : tous(`${titre} ${texte}`) ? 2 : 3);
  return liste.map((x) => [x[0], rang(x)]).filter(([, r]) => r < 3).sort((a, b) => a[1] - b[1]).map(([x]) => x);
};
export async function chercher(q, page = 0) {
  const r = retenir(await demander(`/api/recherche.json?q=${encodeURIComponent(q)}&page=${page}`)), mots = plat(q).split(/\s+/).filter(Boolean);
  return page ? r : { ...r, sujets: dans(FOIN.sujets, mots), choses: dans(FOIN.choses, mots), recettes: dans(FOIN.recettes, mots), sport: dans(FOIN.sport, mots) };
}
export const lister = async (filtre, page) => retenir(await demander(`/api/posts.json?${new URLSearchParams({ ...filtre, page })}`));

/* ---------- Écrire ---------- */
export const pluriel = (n, mot) => `${n.toLocaleString("fr-FR")} ${mot}${n > 1 ? "s" : ""}`;
export const jour = (iso) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }).replaceAll(" ", "\u00a0");

/** h("a.bouton", { href }, enfants…) : fabrique un élément. */
export function h(sel, attrs = {}, ...enfants) {
  const [tag, ...classes] = sel.split(".");
  const el = document.createElement(tag);
  if (classes.length) el.className = classes.join(" ");
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "vars") for (const [n, x] of Object.entries(v)) el.style.setProperty(n, x);
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...enfants.flat(9).filter((e) => e !== null && e !== undefined && e !== false && e !== ""));
  return el;
}

/** La légende telle quelle, ligne par ligne, chaque ligne dans son sens de lecture. */
export const motAMot = (code) => post(code).texte
  ? h("div.mot-a-mot", {}, post(code).texte.split("\n").map((l) => h("p", { dir: "auto" }, l || "\u00a0")))
  : h("p.note", {}, "Pas de texte dans l'export d'Instagram pour ce post.");
export const debut = (texte, n = 170) => {
  const t = texte.replace(/[\u2066-\u2069\u200e\u200f]/g, "").replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n).replace(/\s\S*$/, "")}…` : t;
};
export const lienPost = (code) => h("a.lien-post", { href: post(code).lien, target: "_blank", rel: "noopener noreferrer" }, "Ouvrir sur Instagram");

/** L'intégration officielle d'Instagram. Rien n'est chargé tant que Raphael n'a pas cliqué. */
export function apercu(code) {
  const boite = h("div.apercu");
  const cadre = () => h("iframe", {
    src: `https://www.instagram.com/p/${code}/embed/`, title: `Post de @${post(code).auteur}`,
    sandbox: "allow-scripts allow-same-origin allow-popups", referrerpolicy: "no-referrer",
  });
  boite.append(h("button.voir", { type: "button", onclick: () => boite.replaceChildren(cadre()) }, h("span.lecture", { "aria-hidden": "true" }), "Voir le post en petit"));
  return boite;
}
export function boutonCopier(texte, nom) {
  const b = h("button.copier", { type: "button", "aria-live": "polite", onclick: async () => {
    try { await navigator.clipboard.writeText(texte); b.textContent = "Copié"; } catch { b.textContent = "Copie refusée par le navigateur"; }
    setTimeout(() => (b.textContent = nom), 1600);
  } }, nom);
  return b;
}

/* ---------- Naviguer ---------- */
const decoder = (m) => { try { return decodeURIComponent(m); } catch { return m; } };
export const chemin = () => location.hash.slice(1).split("/").filter(Boolean).map(decoder);
export const adresse = (...morceaux) => `#/${morceaux.filter(Boolean).map(encodeURIComponent).join("/")}`;
export const calme = matchMedia("(prefers-reduced-motion: reduce)");

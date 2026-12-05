// Pièces partagées par les six maquettes. Aucun texte de post n'est jamais interprété comme du HTML.
export const bib = await (await fetch("/maquettes/donnees.json")).json();
for (const r of bib.recettes) r.titre = r.titre.replace(/ ([:;!?])/g, "\u00a0$1");

export const CATS = {
  salade: "Salades et entrées", poisson: "Poissons", viande: "Viandes", poulet: "Poulet", legume: "Riz, pâtes et légumes",
  pain: "Hallot et pains", sauce: "Sauces et marinades", sucre: "Desserts et douceurs", menu: "Menus complets",
};
export const MOMENTS = { s: "Shabbat", r: "Roch Hachana", e: "Goûters et école", q: "Tous les jours" };
export const FAMILLES = [...new Set(bib.sujets.map((s) => s.famille))];
export const post = (code) => bib.posts[code];
export const sujet = (id) => bib.sujets.find((s) => s.id === id);
export const recette = (code) => bib.recettes.find((r) => r.code === code);
export const recettes = (moment, cat) => bib.recettes
  .filter((r) => !r.double && r.moments.includes(moment) && (!cat || r.cat === cat))
  .sort((a, b) => b.ecrit - a.ecrit);
export const doubles = (code) => bib.recettes.filter((r) => r.double === code);
/** Les catégories présentes pour un moment : [clé, nombre]. */
export const catsDe = (moment) => Object.keys(CATS).map((c) => [c, recettes(moment, c).length]).filter(([, n]) => n);
export const comptes = (s) => new Set(s.sources.map((x) => post(x.code).auteur)).size;
export const dernier = (s) => s.sources.map((x) => post(x.code).date).sort().at(-1);
/** Les sujets, celui qui a bougé en dernier d'abord. */
export const parFraicheur = () => [...bib.sujets].sort((a, b) => dernier(b).localeCompare(dernier(a)));
/** Le sujet qu'un post a rejoint, et s'il répète un autre post. */
export const rangement = (code) => {
  for (const s of bib.sujets) { const x = s.sources.find((x) => x.code === code); if (x) return { s, meme: x.meme }; }
  return null;
};
/** Cherche dans tous les posts, et garde ce qui est trouvé pour pouvoir l'ouvrir. */
export async function chercher(q) {
  const r = await (await fetch(`/maquettes/recherche.json?q=${encodeURIComponent(q)}`)).json(), bas = q.toLowerCase();
  for (const p of r.posts) bib.posts[p.code] ??= p;
  return { ...r, sujets: bib.sujets.filter((s) => `${s.nom} ${s.ligne}`.toLowerCase().includes(bas)), recettes: bib.recettes.filter((x) => !x.double && x.titre.toLowerCase().includes(bas)) };
}
/** Le résultat d'une recherche, en une phrase. */
export const bilan = (r) => [r.sujets.length && pluriel(r.sujets.length, "sujet"), r.recettes.length && pluriel(r.recettes.length, "recette"),
  r.nombre && `${pluriel(r.nombre, "post")} avec ce mot dans le texte${r.nombre > r.posts.length ? ` (les ${r.posts.length} plus récents ici)` : ""}`].filter(Boolean).join(", ") || "Rien trouvé. Essaie en hébreu ou en anglais.";
export const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;
export const jour = (iso) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
export const prochainVendredi = () => {
  const d = new Date();
  d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7));
  return d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
};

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
  el.append(...enfants.flat(9).filter((e) => e !== null && e !== undefined && e !== false));
  return el;
}

/** La légende telle quelle, ligne par ligne, chaque ligne dans son sens de lecture. */
export const motAMot = (code) => h("div.mot-a-mot", {}, post(code).texte.split("\n").map((l) => h("p", { dir: "auto" }, l || " ")));
export const debut = (code, n = 110) => {
  const t = post(code).texte.replace(/[⁦-⁩‎‏]/g, "").replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n).replace(/\s\S*$/, "")}…` : t;
};

export const lienPost = (code, texte = "Ouvrir sur Instagram") =>
  h("a.lien-post", { href: post(code).lien, target: "_blank", rel: "noopener noreferrer" }, texte);

/** L'intégration officielle d'Instagram. Rien n'est chargé tant que Raphael n'a pas cliqué. */
export function apercu(code) {
  const boite = h("div.apercu");
  const cadre = () => h("iframe", {
    src: `https://www.instagram.com/p/${code}/embed/`, title: `Post de @${post(code).auteur}`,
    sandbox: "allow-scripts allow-same-origin allow-popups", referrerpolicy: "no-referrer",
  });
  boite.append(h("button.voir", { type: "button", onclick: () => boite.replaceChildren(cadre()) },
    h("span.lecture", { "aria-hidden": "true" }), "Voir le post en petit"));
  return boite;
}

export function boutonCopier(texte, nom = "Copier") {
  const b = h("button.copier", { type: "button", onclick: async () => {
    await navigator.clipboard.writeText(texte);
    b.textContent = "Copié";
    setTimeout(() => (b.textContent = nom), 1600);
  } }, nom);
  return b;
}

export const chemin = () => decodeURIComponent(location.hash.slice(1)).split("/").filter(Boolean);
export const adresse = (...morceaux) => `#/${morceaux.map(encodeURIComponent).join("/")}`;
/** Redessine à chaque changement d'adresse : chaque écran a son lien, et le bouton Retour marche. */
export function surNavigation(dessiner) {
  addEventListener("hashchange", () => dessiner(chemin()));
  dessiner(chemin());
}
export const calme = matchMedia("(prefers-reduced-motion: reduce)");

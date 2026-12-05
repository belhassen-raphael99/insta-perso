// Les légendes viennent d'inconnus : tout passe par textContent, jamais par innerHTML.
const $ = (id) => document.getElementById(id);
const el = (balise, classe, texte) => {
  const e = document.createElement(balise);
  if (classe) e.className = classe;
  if (texte !== undefined) e.textContent = texte;
  return e;
};
const jour = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" });
const simple = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

let donnees = { total: 0, posts: [] };
let theme = null;
const ouverts = new Set(); // légendes dépliées : elles le restent quand un nouveau lot arrive

function fiche(p) {
  const a = el("article");
  const haut = el("p", "haut");
  haut.append(el("b", "", p.theme), ` · @${p.auteur} · ${jour.format(new Date(p.aimeLe ?? p.enregistreLe))}${p.enregistre ? " · enregistré" : ""} · `);
  const lien = el("a", "", "voir sur Instagram");
  Object.assign(lien, { href: p.lien, target: "_blank", rel: "noreferrer" });
  haut.append(lien);
  const detail = el("details");
  detail.open = ouverts.has(p.code);
  detail.ontoggle = () => (detail.open ? ouverts.add(p.code) : ouverts.delete(p.code));
  const legende = el("p", "legende", p.texte);
  legende.dir = "auto";
  detail.append(el("summary", "", "Légende d'origine"), legende);
  a.append(haut, el("p", p.resume ? "resume" : "resume vide", p.resume ?? "La légende n'en dit pas assez pour un résumé."), el("p", "mots", p.motsCles.join(" · ")), detail);
  return a;
}

function dessiner() {
  const { total, posts } = donnees;
  $("compte").textContent = `${posts.length} posts classés sur ${total}`;
  $("barre").max = total;
  $("barre").value = posts.length;

  const nombres = new Map();
  for (const p of posts) nombres.set(p.theme, (nombres.get(p.theme) ?? 0) + 1);
  const bouton = (nom, nombre, valeur) => {
    const b = el("button");
    b.type = "button";
    b.setAttribute("aria-pressed", String(theme === valeur));
    b.append(el("span", "", nom), el("span", "", nombre));
    b.onclick = () => { theme = valeur; dessiner(); scrollTo(0, 0); };
    const li = el("li");
    li.append(b);
    return li;
  };
  $("themes").replaceChildren(bouton("Tous", posts.length, null), ...[...nombres].sort((x, y) => y[1] - x[1]).map(([n, c]) => bouton(n, c, n)));

  const mots = simple($("recherche").value).split(/\s+/).filter(Boolean);
  const vus = posts.filter((p) => {
    if (theme && p.theme !== theme) return false;
    const tout = simple([p.theme, p.resume ?? "", p.motsCles.join(" "), p.auteur, p.texte].join(" "));
    return mots.every((m) => tout.includes(m));
  });
  const vide = posts.length ? "Aucun post ne correspond." : "Les premiers posts arrivent ici tout seuls.";
  $("liste").replaceChildren(...(vus.length ? vus.map(fiche) : [el("p", "resume vide", vide)]));
}

async function rafraichir() {
  try {
    const neuf = await (await fetch("/essai.json")).json();
    if (JSON.stringify(neuf) !== JSON.stringify(donnees)) { donnees = neuf; dessiner(); }
  } catch { $("compte").textContent = "Le serveur est arrêté."; }
}

$("recherche").oninput = dessiner;
await rafraichir();
setInterval(rafraichir, 3000);

// La Galerie : http://localhost:4777. Visible depuis ce Mac seulement, jamais gardée en cache.
// Aussi : /maquettes (les 6 propositions) et /essai (le suivi de l'essai de 200 posts).
import { createServer } from "node:http";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DONNEES, lire } from "../outils/lots.ts";
import { bibliotheque, chercher, fichierMaquette } from "../outils/maquettes/donnees.ts";
import { charger } from "./charger.ts";
import { servirVeille } from "./servir.js";

const PORT = 4777;
const ICI = dirname(fileURLToPath(import.meta.url));
const APERCU = join(ICI, "../outils/apercu");
// Les données se relisent seules quand elles changent (arrivée automatique) : vérifié au plus toutes les 5 secondes.
const SOURCES = ["posts.json", "classement/sonnet.jsonl", ...["noms", "sujets", "recettes", "sport"].map((n) => `regroupement/${n}.json`)].map((f) => join(DONNEES, f));
const dates = () => SOURCES.map((f) => { try { return statSync(f).mtimeMs; } catch { return 0; } }).join(",");
let { posts, g } = charger(), bib = JSON.stringify(g.bibliotheque()), vues = dates(), regardeA = Date.now();
function aJour() {
  if (Date.now() - regardeA < 5000) return;
  regardeA = Date.now();
  const d = dates();
  if (d === vues) return;
  try { ({ posts, g } = charger()); bib = JSON.stringify(g.bibliotheque()); vues = d; console.log("Données relues."); }
  catch (e) { console.error(`Données pas relues (${(e as Error).message}) : nouvel essai dans 5 s.`); }
}

// La veille IA (outils/veille.ts), relue quand elle change. Absente tant qu'elle n'a pas été préparée.
const VEILLE = join(DONNEES, "veille/veille.json");
let veille: { date: number; v: ReturnType<typeof servirVeille> } | null = null;
function lireVeille() {
  try {
    const date = statSync(VEILLE).mtimeMs;
    if (veille?.date !== date) veille = { date, v: servirVeille(JSON.parse(readFileSync(VEILLE, "utf8")), (code) => g.post(code)) };
    return veille.v;
  } catch { return null; }
}

// La dernière séance du coach (outils/coach.ts). Absente tant qu'aucune n'a été composée.
const COACH = join(DONNEES, "coach/seance.json");

/** Les lots déjà classés de l'essai. Un lot en cours d'écriture est ignoré jusqu'à la lecture suivante. */
function essai() {
  const dossier = join(DONNEES, "essai");
  const classes = (existsSync(dossier) ? readdirSync(dossier) : []).filter((f) => /^lot-\d+\.json$/.test(f)).sort().flatMap((f) => {
    try { return lire<{ code: string }[]>(`essai/${f}`); } catch { return []; }
  });
  return { total: lire<string[]>("essai-codes.json").length, posts: classes.filter((c) => posts.has(c.code)).map((c) => ({ ...posts.get(c.code), ...c })) };
}

// Liste fermée : aucune adresse ne peut sortir de ces dossiers.
const JS = "text/javascript", CSS = "text/css", HTML = "text/html";
const GALERIE: Record<string, [string, string]> = {
  "/": ["index.html", HTML], "/galerie/style.css": ["style.css", CSS],
  ...Object.fromEntries(["app", "outils", "couvertures", "photos", "rubans", "coach"].map((n) => [`/galerie/${n}.js`, [`${n}.js`, JS]])),
};
const ESSAI: Record<string, [string, string]> = { "/essai": ["index.html", HTML], "/app.js": ["app.js", JS], "/style.css": ["style.css", CSS] };
const INSTAGRAM = "https://www.instagram.com", UNSPLASH = "https://images.unsplash.com";

createServer((requete, reponse) => {
  // Refuse une page web extérieure qui se ferait passer pour localhost.
  if (requete.headers.host !== `localhost:${PORT}` && requete.headers.host !== `127.0.0.1:${PORT}`) return void reponse.writeHead(403).end();
  if (requete.method !== "GET" && requete.method !== "HEAD") return void reponse.writeHead(405).end();
  aJour();
  const envoyer = (type: string, corps: string | Buffer, cadres = "'none'", photos = "") => reponse.writeHead(200, {
    "Content-Type": `${type}; charset=utf-8`,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Content-Security-Policy": `default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data: ${photos}; frame-src ${cadres}; base-uri 'none'; form-action 'none'; frame-ancestors 'self'`,
  }).end(corps);
  const json = (x: unknown) => envoyer("application/json", typeof x === "string" ? x : JSON.stringify(x));

  let url: URL;
  try { url = new URL(requete.url ?? "/", `http://localhost:${PORT}`); } catch { return void reponse.writeHead(400).end(); }
  const chemin = url.pathname, q = (nom: string) => url.searchParams.get(nom) ?? "", n = Math.max(0, Math.trunc(Number(q("page"))) || 0);
  if (chemin === "/api/bibliotheque.json") return void json(bib);
  if (chemin === "/api/posts.json") return void json(g.lister({ theme: q("theme"), outil: q("outil"), enregistres: q("enregistres") === "1", n }));
  if (chemin === "/api/recherche.json") return void json(g.chercher(q("q").slice(0, 200), n));
  if (chemin === "/api/post.json") { const p = g.post(q("code")); return p ? void json(p) : void reponse.writeHead(404).end(); }
  if (chemin === "/api/veille.json") {
    const v = lireVeille(), corps = v && (q("id") ? v.fiche(q("id")) : v.liste);
    return corps ? void json(corps) : void reponse.writeHead(404).end();
  }
  if (chemin === "/api/coach.json") { try { return void json(readFileSync(COACH, "utf8")); } catch { return void reponse.writeHead(404).end(); } }
  if (chemin === "/essai.json") return void json(essai());
  if (chemin === "/maquettes/donnees.json") return void json(bibliotheque(posts));
  if (chemin === "/maquettes/recherche.json") return void json(chercher(posts, q("q")));

  // La Galerie et les maquettes peuvent afficher l'intégration officielle d'un post (au clic) et les photos d'ambiance d'Unsplash.
  const maquette = fichierMaquette(chemin);
  if (maquette) return void envoyer(maquette.type, readFileSync(maquette.chemin), INSTAGRAM, UNSPLASH);
  if (Object.hasOwn(GALERIE, chemin)) return void envoyer(GALERIE[chemin]![1], readFileSync(join(ICI, "public", GALERIE[chemin]![0])), INSTAGRAM, UNSPLASH);
  if (Object.hasOwn(ESSAI, chemin)) return void envoyer(ESSAI[chemin]![1], readFileSync(join(APERCU, ESSAI[chemin]![0])));
  reponse.writeHead(404).end();
}).listen(PORT, "127.0.0.1", () => console.log(`http://localhost:${PORT}`));

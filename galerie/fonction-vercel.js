// La fonction Vercel derrière /api/*.json : les mêmes réponses que le serveur du Mac,
// à partir des données que outils/en-ligne.ts a préparées sur le Mac (jamais depuis GitHub).
// outils/en-ligne.ts la copie dans api/galerie.js, et servir.js dans lib/.
import { readFileSync } from "node:fs";
import { servir, servirVeille } from "../lib/servir.js";

const lireDonnees = (nom) => readFileSync(new URL(`../donnees/${nom}`, import.meta.url), "utf8");
const bibliotheque = lireDonnees("bibliotheque.json");
const g = servir(JSON.parse(lireDonnees("posts.json")));
// La veille IA n'est envoyée que si elle a été préparée sur le Mac.
const veille = (() => { try { return servirVeille(JSON.parse(lireDonnees("veille.json")), g.post); } catch { return null; } })();
// La séance du coach aussi (outils/coach.ts).
const coach = (() => { try { return lireDonnees("coach.json"); } catch { return null; } })();

// Les données ne changent qu'à la mise en ligne suivante, qui vide ce cache.
const repondre = (corps, statut = 200) => new Response(corps, {
  status: statut,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=31536000" },
});

export function GET(requete) {
  const url = new URL(requete.url);
  const q = (nom) => url.searchParams.get(nom) ?? "";
  const n = Math.min(10_000, Math.max(0, Math.trunc(Number(q("page"))) || 0));
  const route = q("route") || (url.pathname.match(/^\/api\/(\w+)\.json$/)?.[1] ?? "");
  if (route === "bibliotheque") return repondre(bibliotheque);
  if (route === "posts") return repondre(JSON.stringify(g.lister({ theme: q("theme"), outil: q("outil"), enregistres: q("enregistres") === "1", n })));
  if (route === "recherche") return repondre(JSON.stringify(g.chercher(q("q").slice(0, 200), n)));
  if (route === "post") {
    const p = g.post(q("code"));
    return p ? repondre(JSON.stringify(p)) : new Response(null, { status: 404 });
  }
  if (route === "veille") {
    const corps = veille && (q("id") ? veille.fiche(q("id")) : veille.liste);
    return corps ? repondre(corps) : new Response(null, { status: 404 });
  }
  if (route === "coach" && coach) return repondre(coach);
  return new Response(null, { status: 404 });
}

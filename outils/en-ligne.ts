// Met la Galerie en ligne sur Vercel, depuis ce Mac : la page + les données préparées ici.
// Les données ne passent jamais par GitHub : elles vont du Mac à Vercel, c'est tout.
//   node outils/en-ligne.ts          prépare donnees/en-ligne/ puis l'envoie en production
//   node outils/en-ligne.ts --essai  prépare seulement, sans rien envoyer
//   node outils/en-ligne.ts --si-change  n'envoie que si la page ou les données ont changé depuis le dernier envoi
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { charger } from "../galerie/charger.ts";
import { DONNEES } from "./lots.ts";

const PROJET = "insta-perso";
const ICI = dirname(fileURLToPath(import.meta.url)), GALERIE = join(ICI, "../galerie");
const DOSSIER = join(DONNEES, "en-ligne"); // dans donnees/ : ignoré par git, hors d'iCloud

// Repart de zéro, sauf .vercel (le lien vers le projet Vercel) et .empreinte (ce qui a été envoyé la dernière fois).
const GARDES = new Set([".vercel", ".empreinte"]);
mkdirSync(DOSSIER, { recursive: true });
for (const f of readdirSync(DOSSIER)) if (!GARDES.has(f)) rmSync(join(DOSSIER, f), { recursive: true, force: true });
const ecrire = (chemin: string, contenu: string) => { mkdirSync(dirname(join(DOSSIER, chemin)), { recursive: true }); writeFileSync(join(DOSSIER, chemin), contenu); };

// La page, telle qu'en local.
cpSync(join(GALERIE, "public"), join(DOSSIER, "public/galerie"), { recursive: true });
rmSync(join(DOSSIER, "public/galerie/index.html"));
cpSync(join(GALERIE, "public/index.html"), join(DOSSIER, "public/index.html"));
ecrire("public/robots.txt", "User-agent: *\nDisallow: /\n");

// Les réponses de /api, avec le même code que le serveur du Mac.
cpSync(join(GALERIE, "fonction-vercel.js"), join(DOSSIER, "api/galerie.js"));
cpSync(join(GALERIE, "servir.js"), join(DOSSIER, "lib/servir.js"));
const { posts, g } = charger();
ecrire("donnees/bibliotheque.json", JSON.stringify(g.bibliotheque()));
ecrire("donnees/posts.json", JSON.stringify(g.prets));
// La veille IA, si elle a été préparée (outils/veille.ts). L'inventaire complet du Mac, lui, reste ici.
const VEILLE = join(DONNEES, "veille/veille.json");
if (existsSync(VEILLE)) cpSync(VEILLE, join(DOSSIER, "donnees/veille.json"));
// La dernière séance du coach, si elle existe (outils/coach.ts).
const COACH = join(DONNEES, "coach/seance.json");
if (existsSync(COACH)) cpSync(COACH, join(DOSSIER, "donnees/coach.json"));

// Mêmes règles de sécurité qu'en local, et rien d'indexé par les moteurs de recherche.
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data: https://images.unsplash.com; "
  + "frame-src https://www.instagram.com; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
ecrire("vercel.json", JSON.stringify({
  $schema: "https://openapi.vercel.sh/vercel.json",
  framework: null, buildCommand: "", installCommand: "", outputDirectory: "public",
  functions: { "api/galerie.js": { includeFiles: "{donnees,lib}/**", memory: 1024 } },
  rewrites: [{ source: "/api/:route(bibliotheque|posts|recherche|post|veille|coach).json", destination: "/api/galerie?route=:route" }],
  headers: [{
    source: "/(.*)",
    headers: [
      { key: "Content-Security-Policy", value: CSP },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "no-referrer" },
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
    ],
  }],
}, null, 2) + "\n");
ecrire("package.json", JSON.stringify({ name: PROJET, private: true, type: "module", engines: { node: "24.x" } }, null, 2) + "\n");

console.log(`Prêt : ${posts.size} posts, ${g.bibliotheque().sujets.length} sujets → ${DOSSIER}`);
if (process.argv.includes("--essai")) process.exit(0);

// L'empreinte de tout ce qui part : mêmes fichiers, même contenu = rien à envoyer.
const h = createHash("sha256");
for (const f of (readdirSync(DOSSIER, { recursive: true, encoding: "utf8" }) as string[]).filter((f) => !GARDES.has(f.split("/")[0]!)).sort()) {
  if (statSync(join(DOSSIER, f)).isFile()) h.update(f).update(readFileSync(join(DOSSIER, f)));
}
const empreinte = h.digest("hex"), fichierEmpreinte = join(DOSSIER, ".empreinte");
if (process.argv.includes("--si-change") && existsSync(fichierEmpreinte) && readFileSync(fichierEmpreinte, "utf8") === empreinte) {
  console.log("Rien de changé depuis le dernier envoi : rien n'est envoyé.");
  process.exit(0);
}

if (!existsSync(join(DOSSIER, ".vercel"))) execFileSync("vercel", ["link", "--yes", "--project", PROJET], { cwd: DOSSIER, stdio: "inherit" });
execFileSync("vercel", ["deploy", "--prod", "--yes"], { cwd: DOSSIER, stdio: "inherit" });
writeFileSync(fichierEmpreinte, empreinte);
console.log("En ligne : https://insta-perso.vercel.app");

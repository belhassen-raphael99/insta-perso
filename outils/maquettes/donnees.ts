// Ce que les maquettes affichent : les fiches écrites à la main + le texte exact des posts.
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Post } from "../lire-export.ts";

const ICI = dirname(fileURLToPath(import.meta.url));
const FICHES = join(ICI, "../../donnees/maquettes");
const json = (f: string) => JSON.parse(readFileSync(join(FICHES, f), "utf8"));
const quand = (p: Post) => p.enregistreLe ?? p.aimeLe ?? "";
const TECH = /claude|קלוד|\bai\b|\bia\b|skill|agent|gpt|בינה|סוכנ|github|prompt|n8n|gemini/i;

type Recette = { code: string; cat: string; moments: string[]; titre: string; ecrit: boolean; double?: string };
type Sujet = { id: string; skill: string | null; sources: [string, string, string?][] };

const court = (p: Post) => ({ auteur: p.auteur, date: quand(p), texte: p.texte ?? "", lien: p.lien, type: p.type, enregistre: p.enregistre });

export function bibliotheque(posts: Map<string, Post>) {
  const recettes: Recette[] = json("recettes.json");
  const sujets = (json("sujets.json") as Sujet[]).map((s) => ({
    ...s,
    installe: s.skill !== null && existsSync(join(homedir(), ".claude/skills", s.skill)),
    sources: s.sources.map(([code, apport, meme]) => ({ code, apport, meme })),
  }));
  const recents = [...posts.values()].filter((p) => p.enregistre && p.texte && TECH.test(p.texte))
    .sort((a, b) => quand(b).localeCompare(quand(a))).slice(0, 40).map((p) => p.code);
  const codes = new Set([...recettes.map((r) => r.code), ...recents, ...sujets.flatMap((s) => s.sources.map((x) => x.code))]);
  // Combien de posts gardés (aimés ou enregistrés) par mois, sur les 12 derniers mois.
  const parMois = new Map<string, number>();
  for (const p of posts.values()) parMois.set(quand(p).slice(0, 7), (parMois.get(quand(p).slice(0, 7)) ?? 0) + 1);
  const mois = [...parMois].filter(([m]) => m).sort(([a], [b]) => a.localeCompare(b)).slice(-12);
  return {
    total: posts.size, mois, recettes, sujets, recents,
    posts: Object.fromEntries([...codes].map((c) => {
      const p = posts.get(c);
      if (!p) throw new Error(`Fiche sans post : ${c}`);
      return [c, court(p)];
    })),
  };
}

/** Cherche tous les mots dans toutes les légendes, les plus récentes d'abord. */
export function chercher(posts: Map<string, Post>, q: string) {
  const mots = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!mots.length) return { nombre: 0, posts: [] };
  const trouves = [...posts.values()].filter((p) => {
    const t = `${p.texte ?? ""} ${p.auteur ?? ""} ${p.collections.join(" ")}`.toLowerCase();
    return mots.every((m) => t.includes(m));
  }).sort((a, b) => quand(b).localeCompare(quand(a)));
  return { nombre: trouves.length, posts: trouves.slice(0, 60).map((p) => ({ code: p.code, ...court(p) })) };
}

const PAGES = ["table", "poste", "carte", "cinema", "brume", "galerie"];
const TYPES: Record<string, string> = { js: "text/javascript", css: "text/css", html: "text/html" };

/** Liste fermée : aucune adresse ne peut sortir du dossier des maquettes. */
export function fichierMaquette(chemin: string) {
  const [, nom = "index", ext = "html"] = /^\/maquettes(?:\/([a-z]+))?(?:\.(js|css))?$/.exec(chemin) ?? [, ""];
  const permis = ext === "html" ? ["index", ...PAGES] : ["index", "commun", "plats", "photos", "rubans", ...PAGES];
  const fichier = join(ICI, `${nom}.${ext}`);
  return permis.includes(nom) && existsSync(fichier) ? { chemin: fichier, type: TYPES[ext]! } : null;
}

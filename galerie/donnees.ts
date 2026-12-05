// Ce que la Galerie montre : les pages écrites, les recettes, le sport, et la recherche dans tous les posts. Aucun réseau ici.
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { Fiche } from "../outils/classer.ts";
import type { Post } from "../outils/lire-export.ts";
import { quand } from "../outils/lots.ts";
import { plat, servir } from "./servir.js";

export { PAR_PAGE, plat } from "./servir.js";

export type Sujet = {
  id: string; nom: string; famille: string; ligne: string; skill: string | null; explication: string[];
  desaccord: string | null; essayer: string | null; sources: [string, string, string?][];
};
export type Recette = { code: string; cat: string; moments: string[]; titre: string; ecrit: boolean; double?: string };
export type Seance = { code: string; titre: string; rayons: string[]; ecrit: boolean; double?: string };
export type Sources = {
  posts: Map<string, Post>; fiches: Fiche[]; noms: Record<string, string>; themes: Record<string, string[]>;
  sujets: Sujet[]; recettes: Recette[]; sport: Seance[];
};
type Entree = { p: Post; date: string; theme: string; outil: string | null; resume: string | null; foin: string };

const SKILLS = join(homedir(), ".claude/skills");

export function galerie({ posts, fiches, noms, themes, sujets, recettes, sport }: Sources) {
  const cle = new Map(Object.entries(themes).map(([k, [nom]]) => [nom, k]));
  const fiche = new Map(fiches.map((f) => [f.code, f]));
  const entrees: Entree[] = [...posts.values()].map((p) => {
    const f = fiche.get(p.code), outil = f?.sujet ? noms[f.sujet] ?? f.sujet : null;
    return {
      p, date: quand(p), outil, resume: f?.resume ?? null, theme: (f && cle.get(f.theme)) ?? "vide",
      foin: plat([p.texte, p.auteur, p.nomAuteur, p.collections.join(" "), f?.resume, f?.motsCles.join(" "), outil].filter(Boolean).join(" \n ")),
    };
  }).sort((a, b) => b.date.localeCompare(a.date));
  const parCode = new Map(entrees.map((e) => [e.p.code, e]));

  // Où un post est déjà rangé : un post peut être dans deux pages.
  const pages = new Map<string, string[]>();
  for (const s of sujets) for (const [code] of s.sources) pages.set(code, [...(pages.get(code) ?? []), s.id]);
  const plats = new Set(recettes.map((r) => r.code)), seances = new Set(sport.map((s) => s.code));

  const carte = ({ p, date, theme, outil, resume }: Entree) => ({
    code: p.code, auteur: p.auteur, date, texte: p.texte ?? "", lien: p.lien, type: p.type, enregistre: p.enregistre, theme, outil, resume,
    pages: pages.get(p.code) ?? [], recette: plats.has(p.code), seance: seances.has(p.code),
  });
  const compter = (liste: (string | null)[]) => {
    const n = new Map<string, number>();
    for (const x of liste) if (x) n.set(x, (n.get(x) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1]);
  };

  const cites = [...new Set([...sujets.flatMap((s) => s.sources.map(([c]) => c)), ...plats, ...seances])];
  const orphelin = cites.find((c) => !parCode.has(c));
  if (orphelin) throw new Error(`Une fiche cite un post absent de l'export : ${orphelin}`);

  /** Chaque post une fois préparé : sa fiche, et tout son texte pour la recherche. C'est ce que reçoit aussi Vercel. */
  const prets = entrees.map((e) => ({ carte: carte(e), foin: e.foin }));

  return {
    ...servir(prets),
    prets,
    /** Tout ce que la page garde en mémoire : les fiches écrites et les posts qu'elles citent. */
    bibliotheque: () => ({
      total: posts.size,
      sujets: sujets.map((s) => ({ ...s, installe: s.skill !== null && existsSync(join(SKILLS, s.skill)), sources: s.sources.map(([code, apport, meme]) => ({ code, apport, meme })) })),
      recettes, sport,
      themes: [...Object.entries(themes).map(([k, [nom, dedans]]) => ({ cle: k, nom, dedans })), { cle: "vide", nom: "Posts sans texte", dedans: "ceux que l'export donne sans légende" }]
        .map((t) => {
          const dedans = entrees.filter((e) => e.theme === t.cle);
          return { ...t, nombre: dedans.length, outils: compter(dedans.map((e) => e.outil)).filter(([, n]) => n >= 5).slice(0, 12) };
        }).filter((t) => t.nombre),
      enregistres: entrees.filter((e) => e.p.enregistre).length,
      posts: Object.fromEntries(cites.map((c) => [c, carte(parCode.get(c)!)])),
    }),
  };
}

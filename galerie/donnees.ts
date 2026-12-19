// Ce que la Galerie montre : les pages écrites, les recettes, le sport, et la recherche dans tous les posts. Aucun réseau ici.
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { Fiche } from "../outils/classer.ts";
import { langueDe, type EnHebreu, type Langue } from "../outils/langue.ts";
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
/** Ce qu'écrit outils/langue.ts : les fiches en hébreu des posts en hébreu, et la traduction française des autres légendes étrangères. */
export type Langues = { hebreu: Map<string, EnHebreu>; francais: Map<string, string> };
export type Sources = {
  posts: Map<string, Post>; fiches: Fiche[]; noms: Record<string, string>; themes: Record<string, string[]>;
  sujets: Sujet[]; recettes: Recette[]; sport: Seance[]; langues?: Langues;
};
type Entree = { p: Post; date: string; theme: string; outil: string | null; resume: string | null; langue: Langue; traduction: string | null; foin: string };

const SKILLS = join(homedir(), ".claude/skills");

export function galerie({ posts, fiches, noms, themes, sujets, langues, ...rayons }: Sources) {
  const hebreu = langues?.hebreu ?? new Map<string, EnHebreu>(), francais = langues?.francais ?? new Map<string, string>();
  const langue = (code: string) => langueDe(posts.get(code)?.texte);
  // Une recette ou une séance tirée d'un post en hébreu porte son titre hébreu ; le titre français reste pour la recherche.
  const dansSaLangue = <T extends { code: string; titre: string }>(x: T) => {
    const l = langue(x.code), he = l === "he" ? hebreu.get(x.code)?.titre : null;
    return he ? { ...x, titre: he, titreFr: x.titre, langue: l } : { ...x, langue: l };
  };
  const recettes = rayons.recettes.map(dansSaLangue), sport = rayons.sport.map(dansSaLangue);
  const cle = new Map(Object.entries(themes).map(([k, [nom]]) => [nom, k]));
  const fiche = new Map(fiches.map((f) => [f.code, f]));
  const entrees: Entree[] = [...posts.values()].map((p) => {
    const f = fiche.get(p.code), outil = f?.sujet ? noms[f.sujet] ?? f.sujet : null;
    // Post en hébreu : son résumé hébreu dès qu'il est écrit (sinon le français, en attendant). Autre langue : sa traduction française.
    const l = langueDe(p.texte), he = l === "he" ? hebreu.get(p.code) : undefined, traduction = l === "fr" ? francais.get(p.code) ?? null : null;
    return {
      p, date: quand(p), outil, resume: he ? he.resume : f?.resume ?? null, theme: (f && cle.get(f.theme)) ?? "vide", langue: l, traduction,
      foin: plat([p.texte, traduction, p.auteur, p.nomAuteur, p.collections.join(" "), f?.resume, he?.resume, he?.titre, f?.motsCles.join(" "), outil].filter(Boolean).join(" \n ")),
    };
  }).sort((a, b) => b.date.localeCompare(a.date));
  const parCode = new Map(entrees.map((e) => [e.p.code, e]));

  // Où un post est déjà rangé : un post peut être dans deux pages.
  const pages = new Map<string, string[]>();
  for (const s of sujets) for (const [code] of s.sources) pages.set(code, [...(pages.get(code) ?? []), s.id]);
  const plats = new Set(recettes.map((r) => r.code)), seances = new Set(sport.map((s) => s.code));

  const carte = ({ p, date, theme, outil, resume, langue, traduction }: Entree) => ({
    code: p.code, auteur: p.auteur, date, texte: p.texte ?? "", lien: p.lien, type: p.type, enregistre: p.enregistre, theme, outil, resume, langue, traduction,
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

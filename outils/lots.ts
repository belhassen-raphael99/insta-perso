// Ce que partagent les outils qui envoient des posts à Claude après le classement : lire les données, travailler par lots.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Fiche } from "./classer.ts";
import type { Post } from "./lire-export.ts";

export const DONNEES = join(dirname(fileURLToPath(import.meta.url)), "../donnees");
export const SORTIE = join(DONNEES, "regroupement");

export const lire = <T>(chemin: string): T => JSON.parse(readFileSync(join(DONNEES, chemin), "utf8"));
export const lignes = <T>(chemin: string): T[] => existsSync(join(DONNEES, chemin))
  ? readFileSync(join(DONNEES, chemin), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];
export const ecrire = (nom: string, donnees: unknown) => { mkdirSync(SORTIE, { recursive: true }); writeFileSync(join(SORTIE, nom), JSON.stringify(donnees, null, 1) + "\n"); };
export const ajouter = (nom: string, donnees: object[]) => { mkdirSync(SORTIE, { recursive: true }); appendFileSync(join(SORTIE, nom), donnees.map((d) => JSON.stringify(d) + "\n").join("")); };
export const ecrireLignes = (nom: string, donnees: object[]) => writeFileSync(join(SORTIE, nom), donnees.map((d) => JSON.stringify(d) + "\n").join(""));

export const lirePosts = () => new Map(lire<Post[]>("posts.json").map((p) => [p.code, p]));
export const lireFiches = () => lignes<Fiche>("classement/sonnet.jsonl");
export const quand = (p: Post) => (p.enregistreLe ?? p.aimeLe ?? "").slice(0, 10);

/** Vrai si un texte contient de l'hébreu, de l'arabe ou du cyrillique : nos fiches s'écrivent en lettres latines. */
export const pasLatin = (t: string) => /[֐-ۿЀ-ӿ]/.test(t);

export const decouper = <T>(liste: T[], taille: number) =>
  Array.from({ length: Math.ceil(liste.length / taille) }, (_, i) => liste.slice(i * taille, (i + 1) * taille));

/** Trois travaux à la fois. Trois échecs de suite = on arrête (limite de l'abonnement, connexion…). Rend le nombre d'échecs. */
export async function enParallele<T>(travaux: T[], faire: (t: T) => Promise<void>, enMemeTemps = 3) {
  const file = [...travaux];
  let deSuite = 0, rates = 0;
  await Promise.all(Array.from({ length: enMemeTemps }, async () => {
    for (let t = file.shift(); t !== undefined; t = file.shift()) {
      try { await faire(t); deSuite = 0; } catch (e) {
        rates++;
        console.error((e as Error).message);
        if (++deSuite >= 3) { rates += file.length; file.length = 0; }
      }
    }
  }));
  return rates;
}

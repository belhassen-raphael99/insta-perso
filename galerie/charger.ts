// Monte la Galerie à partir des fichiers de donnees/. Pour le serveur du Mac et pour la mise en ligne.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { lireFrancais, lireHebreu } from "../outils/langue.ts";
import { lire, lireFiches, lirePosts } from "../outils/lots.ts";
import { galerie } from "./donnees.ts";

const ICI = dirname(fileURLToPath(import.meta.url));

export function charger() {
  const posts = lirePosts();
  return {
    posts,
    g: galerie({
      posts, fiches: lireFiches(), themes: JSON.parse(readFileSync(join(ICI, "../outils/themes.json"), "utf8")), noms: lire("regroupement/noms.json"),
      sujets: lire("regroupement/sujets.json"), recettes: lire("regroupement/recettes.json"), sport: lire("regroupement/sport.json"),
      langues: { hebreu: lireHebreu(), francais: lireFrancais() },
    }),
  };
}

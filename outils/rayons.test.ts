import assert from "node:assert/strict";
import { test } from "node:test";
import type { Fiche } from "./classer.ts";
import type { Post } from "./lire-export.ts";
import { DEMANDES, avecLaMain, doubles, sures } from "./rayons.ts";

const post = (code: string, texte: string, aimeLe = "2026-01-01", collections: string[] = []) => ({ code, texte, aimeLe, enregistreLe: null, collections }) as unknown as Post;
const fiche = (theme: string) => ({ theme }) as Fiche;

test("un rayon regarde son thème, et les posts rangés ailleurs qui en parlent", () => {
  const { recettes, sport } = DEMANDES;
  assert.ok(recettes.candidat(post("A", "miam"), fiche("Cuisine et recettes")));
  assert.ok(recettes.candidat(post("A", "Ingrédients : farine"), fiche("Bébé, enfants et famille")));
  assert.ok(!recettes.candidat(post("A", "CSS Grid"), fiche("Développement et code")));
  assert.ok(sport.candidat(post("A", "full body workout"), fiche("Humour et divertissement")));
  assert.ok(!sport.candidat(post("A", "recette"), fiche("Cuisine et recettes")));
});

test("une réponse douteuse n'est pas gardée", () => {
  const lot = [post("A", "a"), post("B", "b"), post("C", "c")];
  assert.deepEqual(sures(lot, [{ n: 0, titre: "Hallot" }, { n: 1, titre: "חלה" }, { n: 2, titre: "x" }, { n: 2, titre: "y" }, { n: 9, titre: "z" }]), [{ titre: "Hallot", code: "A" }]);
});

test("deux légendes identiques : la plus récente reste, l'autre pointe vers elle", () => {
  const long = "Une recette assez longue pour que deux légendes identiques ne soient pas un hasard, avec 3 œufs.";
  const d = doubles([post("vieux", long, "2024-01-01"), post("neuf", `🍞 ${long.toUpperCase()} !!`, "2026-01-01"), post("court", "miam"), post("court2", "miam")]);
  assert.deepEqual([...d], [["vieux", "neuf"]]);
});

test("une recette rangée à la main garde sa fiche", () => {
  assert.deepEqual(avecLaMain([{ code: "A", titre: "main" } as { code: string }], [{ code: "A", titre: "machine" }, { code: "B", titre: "neuve" }]), [{ code: "A", titre: "main" }, { code: "B", titre: "neuve" }]);
});

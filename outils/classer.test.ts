// Aucun appel à Claude ici : seulement ce qu'on envoie et ce qu'on accepte en retour.
import assert from "node:assert/strict";
import { test } from "node:test";
import { consigne, fiches, message, parImportance, schema, type Themes } from "./classer.ts";
import type { Post } from "./lire-export.ts";

const themes: Themes = { cui: ["Cuisine et recettes", "plats"], dev: ["Développement et code", "CSS"] };
const post = (code: string, texte: string, collections: string[] = []) => ({ code, texte, auteur: "chef_test", collections, lien: "x", aimeLe: "2026" }) as unknown as Post;
const lot = [post("A", "x".repeat(900)), post("B", "deux", ["Pâtisserie"]), post("C", "trois")];
const rep = (n: number, plus = {}) => ({ n, theme: "cui", resume: "Un plat.", mots: ["plat"], sujet: null, ...plus });

test("on n'envoie que l'auteur, la collection et le début de la légende", () => {
  const envoye = JSON.parse(message(lot));
  assert.equal(envoye[0].legende.length, 420);
  assert.deepEqual(envoye[1], { n: 1, auteur: "chef_test", rangeDans: ["Pâtisserie"], legende: "deux" });
  assert.match(consigne(themes), /cui = Cuisine et recettes : plats/);
  assert.deepEqual(schema(themes).properties.posts.items.properties.theme.enum, ["cui", "dev"]);
});

test("chaque réponse retrouve son post, même dans le désordre", () => {
  const f = fiches(lot, { posts: [rep(2, { resume: " " }), rep(0, { theme: "dev", sujet: "CSS Grid" })] }, themes);
  assert.deepEqual(f.map((x) => [x.code, x.theme, x.resume, x.sujet]), [["C", "Cuisine et recettes", null, null], ["A", "Développement et code", "Un plat.", "CSS Grid"]]);
});

test("une réponse douteuse n'est pas gardée : numéro inconnu ou en double, thème inventé, hébreu", () => {
  const posts = [rep(9), rep(0), rep(0), rep(1, { theme: "zzz" }), rep(2, { mots: ["עוגה"] })];
  assert.deepEqual(fiches(lot, { posts }, themes), []);
});

test("les enregistrés passent d'abord, puis les plus récents", () => {
  const p = (code: string, enregistreLe: string | null, aimeLe: string | null) => ({ code, enregistre: enregistreLe !== null, enregistreLe, aimeLe }) as unknown as Post;
  const ordre = [p("vieux", null, "2019"), p("neuf", null, "2026"), p("garde", "2020", "2020"), p("garde2", "2025", null)].sort(parImportance);
  assert.deepEqual(ordre.map((x) => x.code), ["garde2", "garde", "neuf", "vieux"]);
});

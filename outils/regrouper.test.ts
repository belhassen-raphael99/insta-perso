// Aucun appel à Claude ici : seulement ce qu'on accepte en retour.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Post } from "./lire-export.ts";
import { cle, defaut, groupes, nombresAbsents, rangementsSurs, sourcesUtiles, sujetsSurs, unir, type Explication } from "./regrouper.ts";

const post = (code: string, auteur = "a", aimeLe = "2026-01-01") => ({ code, auteur, texte: "t", aimeLe, enregistreLe: null }) as unknown as Post;
const sujets = [{ id: "un", nom: "Un", famille: "F", ligne: "l" }, { id: "deux", nom: "Deux", famille: "F", ligne: "l" }, { id: "trois", nom: "Trois", famille: "F", ligne: "l" }];

test("les écritures d'un même outil ont la même clé, pas les outils voisins", () => {
  assert.equal(new Set(["React.js", "ReactJS", "react", "React js"].map(cle)).size, 1);
  for (const [a, b] of [["HTML/CSS/JS", "HTML/CSS"], ["C", "C++"], ["CSS", "C"], ["JS", "React"], ["Claude", "Claude Code"]] as const) assert.notEqual(cle(a), cle(b));
  assert.equal(cle("JS"), "js");
});

test("un nom n'entre que dans un groupe, et les numéros inconnus sont ignorés", () => {
  assert.deepEqual(unir(["A", "B", "C"], [{ nom: "AB", numeros: [0, 1, 9] }, { nom: "BC", numeros: [1, 2] }]), { A: "AB", B: "AB", C: "BC" });
});

test("les sujets ont un identifiant lisible et unique", () => {
  const s = sujetsSurs([{ nom: "Créer un site", famille: "Sites", ligne: "x" }, { nom: "Creer un site", famille: "Sites", ligne: "y" }, { nom: "אתר", famille: "Sites", ligne: "z" }]);
  assert.deepEqual(s.map((x) => x.id), ["creer-un-site"]);
});

test("un post mal rangé repassera : numéro inconnu, en double, sujet qui n'existe pas", () => {
  const lot = [post("A"), post("B"), post("C")];
  assert.deepEqual(rangementsSurs(lot, [{ n: 0, sujets: [2, 2, 0, 1] }, { n: 1, sujets: [7] }, { n: 2, sujets: [] }, { n: 5, sujets: [0] }], sujets), [{ code: "A", sujets: ["trois", "un"] }, { code: "C", sujets: [] }]);
  assert.deepEqual(rangementsSurs(lot, [{ n: 0, sujets: [0] }, { n: 0, sujets: [1] }], sujets), []);
});

test("un regroupement demande deux comptes différents", () => {
  const posts = new Map([post("A", "x", "2026-02-01"), post("B", "y", "2025-01-01"), post("C", "x")].map((p) => [p.code, p]));
  const g = groupes(sujets, [{ code: "A", sujets: ["un", "deux"] }, { code: "B", sujets: ["un"] }, { code: "C", sujets: ["deux"] }], posts);
  assert.deepEqual(g.map((x) => [x.sujet.id, x.posts.map((p) => p.code)]), [["un", ["B", "A"]]]);
});

test("une explication doit citer chaque post une fois, en lettres latines", () => {
  const e = (plus: Partial<Explication>): Explication => ({ ligne: "l", explication: ["p"], aSavoir: null, essayer: null, skill: null, sources: [{ n: 0, apport: "x", memeQue: null }, { n: 1, apport: "y", memeQue: 0 }], ...plus });
  const deux = [post("A"), post("B")];
  assert.equal(defaut(e({}), deux), null);
  for (const plus of [{ sources: [{ n: 0, apport: "x", memeQue: null }] }, { explication: [] }, { ligne: "שלום" }, { sources: [{ n: 0, apport: "x", memeQue: 0 }, { n: 1, apport: "y", memeQue: null }] }]) assert.notEqual(defaut(e(plus), deux), null);
});

test("les nombres absents des légendes sont repérés", () => {
  assert.deepEqual(nombresAbsents("10 000 skills et 5 outils en 3 étapes", "10,000 skills ! 5 tools"), ["3"]);
});

test("un post qui n'apprend rien ne compte pas comme source, même comme modèle d'un autre", () => {
  const sources = [{ n: 0, apport: null, memeQue: null }, { n: 1, apport: "x", memeQue: 0 }, { n: 2, apport: "y ", memeQue: 1 }];
  assert.deepEqual(sourcesUtiles({ sources }, ["A", "B", "C"]), [["B", "x"], ["C", "y", "B"]]);
});

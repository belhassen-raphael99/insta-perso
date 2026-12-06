import assert from "node:assert/strict";
import { test } from "node:test";
import { galerie, PAR_PAGE, plat, type Sources } from "./donnees.ts";
import { servirVeille } from "./servir.js";

const post = (code: string, reste = {}) => ({
  code, lien: `https://www.instagram.com/p/${code}/`, type: "post", auteur: "chef", nomAuteur: "Le Chef", texte: "Bonjour", hashtags: [],
  aimeLe: "2026-01-01T10:00:00.000Z", enregistreLe: null, aime: true, enregistre: false, collections: [], ...reste,
});
const monter = (liste: object[], reste: Partial<Sources> = {}) => galerie({
  posts: new Map(liste.map((p: any) => [p.code, p])) as Sources["posts"], fiches: [], noms: {}, themes: { dev: ["Développement", "code"] }, sujets: [], recettes: [], sport: [], ...reste,
});
const fiche = (code: string, reste = {}) => ({ code, theme: "Développement", resume: "Un résumé", motsCles: ["React"], sujet: null, ...reste }) as Sources["fiches"][number];

test("la recherche ignore les accents, les majuscules et les voyelles hébraïques", () => {
  assert.equal(plat("Écrémé"), "ecreme");
  assert.equal(plat("שַׁבָּת"), "שבת");
  const g = monter([post("a", { texte: "Gâteau au CHOCOLAT" }), post("b", { texte: "שַׁבָּת שלום" })]);
  assert.deepEqual(g.chercher("gateau chocolat").posts.map((p) => p.code), ["a"]);
  assert.deepEqual(g.chercher("שבת").posts.map((p) => p.code), ["b"]);
});

test("la recherche demande tous les mots, et lit aussi le résumé, l'outil et la collection", () => {
  const g = monter([post("a", { collections: ["À refaire"] }), post("b")], { fiches: [fiche("b", { sujet: "ReactJS" })], noms: { ReactJS: "React" } });
  assert.deepEqual(g.chercher("a refaire").posts.map((p) => p.code), ["a"]);
  assert.deepEqual(g.chercher("resume react").posts.map((p) => p.code), ["b"]);
  assert.equal(g.chercher("resume pizza").nombre, 0);
  assert.equal(g.chercher("   ").nombre, 0);
});

test("les posts arrivent par pages, du plus récent au plus ancien", () => {
  const g = monter(Array.from({ length: PAR_PAGE + 5 }, (_, i) => post(`p${i}`, { aimeLe: new Date(Date.UTC(2025, 0, i + 1)).toISOString() })));
  const [un, deux] = [g.lister({}), g.lister({ n: 1 })];
  assert.equal(un.posts.length, PAR_PAGE);
  assert.equal(un.posts[0]!.code, `p${PAR_PAGE + 4}`);
  assert.equal(un.suite, true);
  assert.equal(deux.posts.length, 5);
  assert.equal(deux.suite, false);
  assert.equal(deux.nombre, PAR_PAGE + 5);
});

test("un outil écrit de deux façons compte pour un seul", () => {
  const liste = Array.from({ length: 6 }, (_, i) => post(`p${i}`));
  const g = monter(liste, { fiches: liste.map((p, i) => fiche(p.code, { sujet: i % 2 ? "ReactJS" : "React" })), noms: { ReactJS: "React" } });
  assert.deepEqual(g.bibliotheque().themes, [{ cle: "dev", nom: "Développement", dedans: "code", nombre: 6, outils: [["React", 6]] }]);
  assert.equal(g.lister({ theme: "dev", outil: "React" }).nombre, 6);
});

test("un post sans texte reste visible, sans résumé", () => {
  const g = monter([post("muet", { texte: null })]);
  assert.equal(g.bibliotheque().themes[0]!.cle, "vide");
  const p = g.lister({ theme: "vide" }).posts[0]!;
  assert.equal(p.texte, "");
  assert.equal(p.resume, null);
});

test("un post cité par deux pages les connaît toutes les deux, et une fiche sans post est refusée", () => {
  const sujet = (id: string) => ({ id, nom: id, famille: "F", ligne: "", skill: null, explication: [], desaccord: null, essayer: null, sources: [["a", "apport"]] }) as Sources["sujets"][number];
  assert.deepEqual(monter([post("a")], { sujets: [sujet("un"), sujet("deux")] }).post("a")!.pages, ["un", "deux"]);
  assert.equal(monter([post("a")]).post("inconnu"), null);
  assert.throws(() => monter([post("b")], { sujets: [sujet("un")] }), /absent de l'export/);
});

test("la veille : la liste sans les extraits, une fiche avec ses posts connus, une fiche inconnue refusée", () => {
  const v = servirVeille([{ id: "n8n", posts: ["a", "z"], quoi: [{ code: "a", texte: "x" }] }], (code: string) => (code === "a" ? { code } : null));
  assert.deepEqual(JSON.parse(v.liste), [{ id: "n8n", posts: ["a", "z"] }]);
  assert.deepEqual(JSON.parse(v.fiche("n8n")!), { fiche: { id: "n8n", posts: ["a", "z"], quoi: [{ code: "a", texte: "x" }] }, cartes: [{ code: "a" }] });
  assert.equal(v.fiche("inconnue"), null);
});

// La veille IA : ce qui est gardé des réponses de Claude, comment les noms se réunissent, et l'état final de chaque fiche.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Post } from "./lire-export.ts";
import { aVerifier, chosesSures, description, etat, lienSur, mentionsDe, rattacher, slug, trisSurs, type FicheVeille, type Outil, type Tri, type Web } from "./veille.ts";

const post = (code: string, texte: string): Post => ({
  code, lien: `https://www.instagram.com/p/${code}/`, type: "post", auteur: "compte", nomAuteur: null, texte, hashtags: [],
  aimeLe: null, enregistreLe: null, aime: true, enregistre: false, collections: [],
});
const fiche = (id: string, genre: FicheVeille["genre"] = "skill"): FicheVeille => ({ id, nom: id, genre, posts: ["A"], comptes: 1, premiere: "2026-01-01", derniere: "2026-01-01", liens: [], quoi: [] });
const tri = (id: string, plus: Partial<Tri> = {}): Tri => ({ id, ce: "x", pourToi: "oui", pourquoi: "y", chezToi: null, proche: null, ...plus });
const web = (plus: Partial<Web>): Web => ({ id: "x", existe: "oui", etat: "actuel", remplacePar: null, inclusDans: null, source: null, installation: null, note: "", le: "2026-12-05", ...plus });

test("la description d'une skill : sur une ligne, entre guillemets, ou en bloc", () => {
  assert.equal(description("---\nname: a\ndescription: Fait une chose.\n---"), "Fait une chose.");
  assert.equal(description('---\ndescription: "Avec : deux points"\n---'), "Avec : deux points");
  assert.equal(description("---\ndescription: >\n  Première ligne\n  et la suite.\nautre: x\n---"), "Première ligne et la suite.");
  assert.equal(description("---\nname: a\n---"), null);
});

test("un lien n'est gardé que s'il est écrit dans la légende", () => {
  const legende = "Le dépôt : github.com/alice/outil et le site https://exemple.dev/doc";
  assert.equal(lienSur("https://github.com/alice/outil", legende), "https://github.com/alice/outil");
  assert.equal(lienSur("https://exemple.dev/doc/", legende), "https://exemple.dev/doc/");
  assert.equal(lienSur("https://github.com/bob/outil", "va voir bob/outil"), "https://github.com/bob/outil"); // dépôt écrit en court
  assert.equal(lienSur("https://outil-devine.com", legende), null); // deviné
  assert.equal(lienSur(null, legende), null);
});

test("ne sont gardées que les choses sûres : numéro connu une fois, nom latin, genre connu", () => {
  const lot = [post("A", "Installe frontend-design"), post("B", "rien")];
  const r = chosesSures(lot, [
    { n: 0, choses: [
      { nom: " frontend-design ", genre: "skill", lien: null, quoi: "Une skill de design." },
      { nom: "כלי", genre: "outil", lien: null, quoi: "nom en hébreu" },
      { nom: "X", genre: "truc" as "outil", lien: null, quoi: "genre inconnu" },
    ] },
    { n: 0, choses: [] }, // le même numéro deux fois
    { n: 7, choses: [] }, // numéro inconnu
  ]);
  assert.deepEqual(r, [{ code: "A", choses: [{ nom: "frontend-design", genre: "skill", lien: null, quoi: "Une skill de design." }] }]);
});

test("les noms nouveaux rejoignent un nom déjà retenu ; les autres restent eux-mêmes", () => {
  const connus = ["Claude Code"];
  const neufs = [{ cle: "claudecodecli", ecrit: "Claude Code CLI" }, { cle: "nanobanana", ecrit: "Nano Banana" }, { cle: "nanobananapro", ecrit: "nano-banana" }, { cle: "n8n", ecrit: "n8n" }];
  const pour = rattacher(connus, neufs, [
    { nom: "Claude Code (CLI)", numeros: [0, 1] }, // contient un nom retenu : ce nom gagne
    { nom: "Nano Banana", numeros: [2, 3, 99] }, // numéro inconnu ignoré
    { nom: "seul", numeros: [4] }, // un seul numéro : pas un groupe
  ]);
  assert.deepEqual(pour, { claudecodecli: "Claude Code", nanobanana: "Nano Banana", nanobananapro: "Nano Banana", n8n: "n8n" });
});

test("« déjà chez toi » et « proche » doivent nommer quelque chose de l'inventaire", () => {
  const inventaire: Outil[] = [{ nom: "frontend-design", genre: "skill", ou: "~/.claude/skills", description: null }];
  const r = trisSurs([fiche("a"), fiche("b"), fiche("c")], [
    { n: 0, ce: "Design.", pourToi: "oui", pourquoi: "Sites.", chezToi: "Frontend-Design", proche: "frontend-design" },
    { n: 1, ce: "Autre.", pourToi: "oui", pourquoi: "Sites.", chezToi: "une skill inventée", proche: "autre invention" },
    { n: 2, ce: "Voisin.", pourToi: "oui", pourquoi: "Sites.", chezToi: null, proche: "frontend-design" },
  ], inventaire);
  assert.deepEqual(r.map((t) => [t.chezToi, t.proche]), [["frontend-design", null], [null, null], [null, "frontend-design"]]);
});

test("l'état d'une fiche", () => {
  assert.equal(etat(undefined, undefined), "pasPourToi");
  assert.equal(etat(tri("a", { pourToi: "non", chezToi: "x" }), undefined), "pasPourToi");
  assert.equal(etat(tri("a", { chezToi: "frontend-design" }), undefined), "deja");
  assert.equal(etat(tri("a"), web({ etat: "integre", inclusDans: "Claude Code" })), "deja");
  assert.equal(etat(tri("a"), web({ etat: "integre", inclusDans: "Cursor" })), "depasse");
  assert.equal(etat(tri("a"), web({ existe: "non", etat: "inconnu" })), "depasse");
  assert.equal(etat(tri("a"), web({ etat: "depasse" })), "depasse");
  assert.equal(etat(tri("a", { pourToi: "peut-etre" }), web({})), "peutEtre");
  assert.equal(etat(tri("a"), web({ existe: "incertain", etat: "inconnu" })), "depasse"); // introuvable
  assert.equal(etat(tri("a"), web({ existe: "incertain", etat: "actuel" })), "aEssayer");
  assert.equal(etat(tri("a"), web({})), "aEssayer");
  assert.equal(etat(tri("a"), undefined), "aEssayer"); // une technique : pas de vérification en ligne
});

test("on ne vérifie en ligne que ce qui est bon pour lui, pas déjà chez lui, avec une page officielle, une seule fois", () => {
  const fiches = [fiche("skill-ok"), fiche("technique", "technique"), fiche("deja"), fiche("non"), fiche("faite")];
  const tris = new Map([["skill-ok", tri("skill-ok")], ["technique", tri("technique")], ["deja", tri("deja", { chezToi: "x" })], ["non", tri("non", { pourToi: "non" })], ["faite", tri("faite")]]);
  assert.deepEqual(aVerifier(fiches, tris, new Set(["faite"])).map((f) => f.id), ["skill-ok"]);
});

test("un identifiant lisible", () => {
  assert.equal(slug("Claude Code — Skills !"), "claude-code-skills");
  assert.equal(slug("כלי"), "chose");
});

test("ses propres comptes ne remplissent pas sa veille", () => {
  const chose = { nom: "Mon logiciel", genre: "outil" as const, lien: null, quoi: "Son logiciel." };
  const posts = new Map([["A", { ...post("A", "x"), auteur: "mon.compte" }], ["B", post("B", "y")]]);
  const r = mentionsDe([{ code: "A", choses: [chose] }, { code: "B", choses: [chose] }, { code: "Z", choses: [chose] }], posts, ["mon.compte"]);
  assert.deepEqual(r.map((m) => m.code), ["B"]); // Z : post inconnu
});

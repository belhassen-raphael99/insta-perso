import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_MINUTES, catalogue, composer, duree, relevesSurs, verifier, type Choix } from "./coach.ts";
import type { Post } from "./lire-export.ts";

const post = (code: string, texte: string) => ({ code, texte }) as Post;
const exo = (extrait: string, nom = extrait, reste = {}) => ({ extrait, nom, zone: "abdos", materiel: [], dose: "", ...reste });
const choix = (code: string, nom: string, reste: Partial<Choix> = {}): Choix => ({ code, nom, zone: "abdos", materiel: [], dose: "", video: false, rayons: ["abdos"], ...reste });
const bloc = (partie: string, n: number, minutes: number, nom = "") => ({ partie, n, nom, minutes, dose: "3 × 12", conseil: "" });
const CHOIX = [choix("A", "Planche", { dose: "3 × 30 s" }), choix("A", "Crunch"), choix("B", "Tractions", { materiel: ["barre"] }), choix("C", "Séance abdos debout", { video: true, zone: null, materiel: null })];
const CHEZ_LUI = { minutes: 45, materiel: ["tapis", "anneaux"] };
const bonne = () => ({ titre: "Abdos du matin", blocs: [bloc("echauffement", -1, 5, "Rotations des épaules"), bloc("corps", 0, 20), bloc("corps", 3, 15), bloc("etirements", -1, 5, "Posture de l'enfant")] });

test("un exercice n'est gardé que si la légende le nomme", () => {
  const lot = [post("A", "Circuit :\n1. Hollow  Body Hold 3x30s\n2. Crunch"), post("B", "séance abdos 🔥")];
  const r = relevesSurs(lot, [
    { n: 0, exercices: [exo("hollow body hold", "Gainage creux", { dose: "3 × 30 s" }), exo("Russian twist", "Rotations russes"), exo("Crunch"), exo("crunch", "Crunch bis")] },
    { n: 1, exercices: [exo("Planche")] },
    { n: 7, exercices: [exo("Crunch")] },
  ]);
  assert.deepEqual(r.map((x) => [x.code, x.exercices.map((e) => e.nom)]), [["A", ["Gainage creux", "Crunch"]], ["B", []]]);
  assert.equal(r[0]!.exercices[0]!.dose, "3 × 30 s");
});

test("un post en hébreu garde ses exercices en hébreu, les autres s'écrivent en français", () => {
  const lot = [post("H", "אימון בטן: פלאנק 30 שניות, כפיפות בטן"), post("F", "Plank and sit-ups")];
  const r = relevesSurs(lot, [{ n: 0, exercices: [exo("פלאנק", "Planche")] }, { n: 1, exercices: [exo("Plank", "פלאנק")] }]);
  assert.deepEqual(r, [{ code: "H", exercices: [{ nom: "פלאנק", extrait: "פלאנק", zone: "abdos", materiel: [], dose: "" }] }]);
});

test("le catalogue : les exercices écrits, sinon le post à suivre en vidéo, jamais un doublon", () => {
  const sport = [{ code: "A", titre: "Circuit abdos", rayons: ["abdos"], ecrit: true }, { code: "B", titre: "Abdos debout", rayons: ["abdos"], ecrit: false },
    { code: "C", titre: "Pas encore relevé", rayons: [], ecrit: true }, { code: "D", titre: "Doublon", rayons: [], ecrit: true, double: "A" }];
  const c = catalogue(sport, [{ code: "A", exercices: [exo("Plank", "Planche"), exo("Crunch")] }, { code: "D", exercices: [exo("Crunch")] }]);
  assert.deepEqual(c.map((x) => [x.code, x.nom, x.video]), [["A", "Planche", false], ["A", "Crunch", false], ["B", "Abdos debout", true], ["C", "Pas encore relevé", true]]);
});

test("une séance de 45 minutes passe, une séance de 46 minutes est refusée", () => {
  const ok = verifier(bonne(), CHOIX, CHEZ_LUI);
  assert.deepEqual(ok.fautes, []);
  assert.equal(ok.seance!.minutes, 45);
  assert.equal(duree(ok.seance!.blocs), 45);

  const longue = bonne();
  longue.blocs[1]!.minutes = 21;
  const non = verifier(longue, CHOIX, CHEZ_LUI);
  assert.equal(non.seance, null);
  assert.match(non.fautes.join(), /46 minutes : 45 au plus, échauffement et étirements compris/);
});

test("demander plus de 45 minutes ne déplace pas la limite, demander moins la baisse", () => {
  const longue = bonne();
  longue.blocs[1]!.minutes = 30;
  assert.equal(MAX_MINUTES, 45);
  assert.equal(verifier(longue, CHOIX, { ...CHEZ_LUI, minutes: 90 }).seance, null);
  assert.equal(verifier(bonne(), CHOIX, { ...CHEZ_LUI, minutes: 30 }).seance, null);
  assert.equal(verifier({ titre: "Court", blocs: [bloc("corps", 0, 30)] }, CHOIX, { ...CHEZ_LUI, minutes: 30 }).seance!.minutes, 30);
});

test("une durée qui n'est pas un nombre entier de minutes est refusée", () => {
  for (const minutes of [0, -5, 2.5, Number.NaN]) assert.equal(verifier({ titre: "Abdos", blocs: [bloc("corps", 0, minutes)] }, CHOIX, CHEZ_LUI).seance, null, String(minutes));
});

test("chaque exercice renvoie à son post, et ce qui ne vient d'aucun post est marqué", () => {
  const renomme = bonne();
  renomme.blocs[1]!.nom = "Un autre nom";
  const { seance } = verifier(renomme, CHOIX, CHEZ_LUI);
  assert.deepEqual(seance!.blocs.map((b) => [b.partie, b.nom, b.code, b.video]), [
    ["echauffement", "Rotations des épaules", null, false], ["corps", "Planche", "A", false], ["corps", "Séance abdos debout", "C", true], ["etirements", "Posture de l'enfant", null, false],
  ]);
  assert.equal(seance!.blocs[1]!.dosePost, "3 × 30 s");
});

test("un exercice inventé, hors liste ou en double est refusé", () => {
  const fautes = (blocs: ReturnType<typeof bloc>[]) => verifier({ titre: "Abdos", blocs }, CHOIX, CHEZ_LUI).fautes.join(" | ");
  assert.match(fautes([bloc("corps", -1, 10, "Burpees")]), /uniquement des exercices de la liste/);
  assert.match(fautes([bloc("corps", 0, 10), bloc("corps", 99, 10)]), /le numéro 99 n'est pas dans la liste/);
  assert.match(fautes([bloc("corps", 0, 10), bloc("corps", 0, 10)]), /déjà dans la séance/);
  assert.match(fautes([bloc("echauffement", -1, 5, "Sauts")]), /aucun exercice venu d'un post/);
  assert.match(fautes([bloc("corps", 0, 10), bloc("echauffement", -1, 5, "")]), /nom en français/);
});

test("un exercice qui demande du matériel absent est refusé", () => {
  const blocs = [bloc("corps", 2, 10)];
  assert.match(verifier({ titre: "Dos", blocs }, CHOIX, CHEZ_LUI).fautes.join(), /il faut barre/);
  assert.deepEqual(verifier({ titre: "Dos", blocs }, CHOIX, { minutes: 45, materiel: ["barre"] }).fautes, []);
});

test("les parties sont remises dans l'ordre", () => {
  const { seance } = verifier({ titre: "Abdos", blocs: [bloc("etirements", -1, 5, "Cobra"), bloc("corps", 1, 10), bloc("echauffement", -1, 5, "Marche sur place")] }, CHOIX, CHEZ_LUI);
  assert.deepEqual(seance!.blocs.map((b) => b.partie), ["echauffement", "corps", "etirements"]);
});

test("une séance refusée est redemandée avec ses fautes, et rien ne sort après trois refus", async (t) => {
  t.mock.method(console, "error", () => {});
  const longue = bonne();
  longue.blocs[1]!.minutes = 40;
  const recus: any[] = [];
  const s = await composer(async (m) => { recus.push(JSON.parse(m)); return recus.length === 1 ? longue : bonne(); }, CHOIX, { ...CHEZ_LUI, envie: "abdos", recents: ["A Crunch", "Z Disparu"] });
  assert.equal(s.minutes, 45);
  assert.equal(recus[0].refusee, undefined);
  assert.match(recus[1].refusee.join(), /65 minutes/);
  assert.deepEqual(recus[0].recents, [1]);
  assert.deepEqual(recus[0].choix[0], { n: 0, nom: "Planche", zone: "abdos", materiel: [], dose: "3 × 30 s", video: false, rayons: ["abdos"] });

  let appels = 0;
  await assert.rejects(composer(async () => { appels++; return longue; }, CHOIX, CHEZ_LUI), /Aucune séance valable après 3 essais/);
  assert.equal(appels, 3);
});

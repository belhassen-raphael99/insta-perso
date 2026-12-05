// Faux contenus, mais structure copiée du vrai export HTML reçu le 02/12/2026.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { lireDate, lireFichiers, ouvrirExport, sourceDuFichier } from "./lire-export.ts";

const boite = (s: string) => `<div class="pam _3-95 _2ph- _a6-g uiBoxWhite noborder">${s}</div>`;
const titre = (s: string) => `<h2 class="_3-95 _2pim _a6-h _a6-i">${s}</h2>`;
const table = (lignes: string) => `<table style="table-layout: fixed;">${lignes}</table>`;
const simple = (nom: string, v: string) => `<tr><td class="_a6_q">${nom}</td><td class="_2piu _a6_r">${v}</td></tr>`;
const large = (s: string) => `<tr><td colspan="2" class="_a6_q">${s}</td></tr>`;
const dedans = (s: string) => `<div>${boite(`<div class="_a6-p">${boite(`<div class="_a6-p">${s}</div>`)}</div>`)}</div>`;

const media = (lien: string, auteur: string, legende?: string, tags: string[] = []) => table(
  large(`URL<div><a target="_blank" href="${lien}">${lien}</a></div>`) +
  (legende ? simple("Légende", legende).repeat(2) : "") +
  (tags.length ? large(`<div>${boite(`${titre("Hashtags")}<div class="_a6-p"><div><div class="_2ph_ _a6_q">Nom</div><div>${tags.map((t) => `<div>${boite(`<div class="_a6-p">${t}</div>`)}</div>`).join("")}</div></div></div>`)}</div>`) : "") +
  large(`<div>${boite(`${titre("Propriétaire")}<div class="_a6-p">${boite(`<div class="_a6-p">${table(large(dedans(table(simple("URL", "https://exemple.test") + simple("Nom", "Chef Test") + simple("Nom de profil", auteur)))))}</div>`)}</div>`)}</div>`));
const entree = (contenu: string, date = "") => boite(`<div class="_3-95 _a6-p">${boite(`<div class="_a6-p">${contenu}</div>`)}</div><div class="_3-94 _a6-o">${date}</div>`);
const page = (...entrees: string[]) => `<html><body><main class="_a706" role="main">${entrees.join("")}</main></body></html>`;
const collection = (nom: string, ...medias: string[]) => entree(table(
  simple("Nom", nom) + simple("Type", "Par défaut") +
  (medias.length ? large(`<div>${boite(`${titre("Contenu multimédia")}<div class="_a6-p">${medias.map((m) => boite(`<div class="_a6-p">${table(large(dedans(m)))}</div>`)).join("")}</div>`)}</div>`) : "")));

const A = "https://www.instagram.com/p/AAA111/";
const B = "https://www.instagram.com/reel/BBB-2_2/";
const likes = page(entree(media(A, "chef_test", "Gâteau &amp; crème &lt;3\nעוגה 🍰", ["עוגה", "food"]), "déc 02, 2026 1:15 am"), entree(media(B, "voyage_test"), "août 19, 2026 11:00 pm"));

test("un post aimé ET enregistré ne fait qu'une fiche complète", () => {
  const { posts, bilan } = lireFichiers([
    { chemin: "a/liked_posts.html", html: likes },
    { chemin: "a/saved_posts.html", html: page(entree(media(A, "chef_test"), "déc 02, 2026 1:20 am")) },
  ]);
  assert.equal(posts.length, 2);
  assert.deepEqual(posts[0], {
    code: "AAA111", lien: A, type: "post", auteur: "chef_test", nomAuteur: "Chef Test",
    texte: "Gâteau & crème <3\nעוגה 🍰", hashtags: ["עוגה", "food"],
    aimeLe: "2026-12-02T09:15:00.000Z", enregistreLe: "2026-12-02T09:20:00.000Z",
    aime: true, enregistre: true, collections: [],
  });
  assert.deepEqual([posts[1]!.type, posts[1]!.texte, posts[1]!.hashtags], ["reel", null, []]);
  assert.deepEqual([bilan.entreesSansPost, bilan.datesIllisibles], [0, []]);
});

test("chaque post d'une collection garde son auteur et porte le nom de la collection", () => {
  const html = page(collection("Pâtisserie", media(A, "chef_test", "Un"), media(B, "voyage_test", "Deux")), collection("Voyages", media(B, "voyage_test")), collection("Vide"));
  const { posts, bilan } = lireFichiers([{ chemin: "saved_collections.html", html }]);
  assert.deepEqual(posts.map((p) => [p.auteur, p.texte, p.collections]), [["chef_test", "Un", ["Pâtisserie"]], ["voyage_test", "Deux", ["Pâtisserie", "Voyages"]]]);
  assert.deepEqual(bilan.collectionsVides, ["Vide"]);
});

test("dates : heure de Californie convertie, hiver et été", () => {
  assert.equal(lireDate("déc 02, 2026 1:15 am"), "2026-12-02T09:15:00.000Z");
  assert.equal(lireDate("juil 04, 2025 12:30 pm"), "2025-07-04T19:30:00.000Z");
  assert.equal(lireDate("juin 01, 2025 12:05 am"), "2025-06-01T07:05:00.000Z");
  assert.equal(lireDate("hier"), null);
});

test("rien n'est avalé en silence : entrée sans post et date illisible sont comptées", () => {
  const { posts, bilan } = lireFichiers([{ chemin: "liked_posts.html", html: page(entree(table(simple("Nom", "x")), "hier")) }]);
  assert.deepEqual([posts.length, bilan.entreesSansPost, bilan.datesIllisibles], [0, 1, ["hier"]]);
});

test("une page coupée ou abîmée arrête la lecture", () => {
  assert.throws(() => lireFichiers([{ chemin: "liked_posts.html", html: "<html>rien</html>" }]), /main/);
  assert.throws(() => lireFichiers([{ chemin: "liked_posts.html", html: "<main><div><table></div></main>" }]), /abîmée/);
});

test("zip ou dossier : seuls les likes et enregistrements sont ouverts", () => {
  assert.equal(sourceDuFichier("messages/inbox/x/message_1.html"), null);
  assert.equal(sourceDuFichier("likes/liked_comments.html"), null);
  const d = mkdtempSync(join(tmpdir(), "insta-"));
  try {
    mkdirSync(join(d, "e/likes"), { recursive: true });
    mkdirSync(join(d, "e/messages"));
    writeFileSync(join(d, "e/likes/liked_posts.html"), likes);
    writeFileSync(join(d, "e/messages/message_1.html"), "privé");
    execFileSync("zip", ["-qr", "../e.zip", "."], { cwd: join(d, "e") });
    for (const source of ["e", "e.zip"]) {
      const lus = ouvrirExport(join(d, source));
      assert.deepEqual(lus.map((f) => f.chemin), ["likes/liked_posts.html"]);
      assert.equal(lireFichiers(lus).posts.length, 2);
    }
  } finally {
    rmSync(d, { recursive: true });
  }
});

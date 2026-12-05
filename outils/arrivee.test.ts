// L'arrivée automatique : trouver les nouveaux exports, les ajouter sans doublon, ne refaire que ce qui a changé.
import assert from "node:assert/strict";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { lireUnExport, racines, trouverExports } from "./arrivee.ts";
import { fusionner, type Post } from "./lire-export.ts";
import { memesCodes } from "./regrouper.ts";

const post = (code: string, plus: Partial<Post> = {}): Post => ({
  code, lien: `https://www.instagram.com/p/${code}/`, type: "post", auteur: null, nomAuteur: null, texte: null, hashtags: [],
  aimeLe: null, enregistreLe: null, aime: false, enregistre: false, collections: [], ...plus,
});

test("un nouvel export s'ajoute sans doublon et sans rien perdre", () => {
  const anciens = [
    post("A", { auteur: "chef", texte: "Gâteau", aime: true, aimeLe: "2026-11-01T10:00:00.000Z", collections: ["Desserts"] }),
    post("B", { aime: true, aimeLe: "2026-10-01T10:00:00.000Z" }),
  ];
  const nouveaux = [
    post("C", { enregistre: true, enregistreLe: "2026-12-05T08:00:00.000Z" }),
    post("A", { enregistre: true, enregistreLe: "2026-12-04T08:00:00.000Z", collections: ["Desserts", "Shabbat"], texte: "autre" }),
    post("B", { auteur: "voyage", aime: true, aimeLe: "2026-10-03T10:00:00.000Z" }),
  ];
  const { posts, ajoutes } = fusionner(anciens, nouveaux);
  assert.deepEqual(ajoutes, ["C"]);
  assert.deepEqual(posts.map((p) => p.code), ["C", "A", "B"]); // les plus récents d'abord
  const a = posts[1]!, b = posts[2]!;
  assert.deepEqual([a.texte, a.aime, a.enregistre, a.collections], ["Gâteau", true, true, ["Desserts", "Shabbat"]]); // le texte connu reste
  assert.deepEqual([b.auteur, b.aimeLe], ["voyage", "2026-10-01T10:00:00.000Z"]); // l'auteur qui manquait arrive, la date la plus ancienne reste
  assert.equal(fusionner(posts, nouveaux).ajoutes.length, 0); // relire le même export n'ajoute rien
  assert.equal(JSON.stringify(fusionner(posts, nouveaux).posts), JSON.stringify(posts)); // ni ne change rien
});

test("un export sans like ni enregistrement est normal ; un export qu'on ne sait pas lire est signalé", () => {
  assert.equal(lireUnExport([]), "illisible"); // pas de page attendue (export en JSON ?)
  assert.equal(lireUnExport([{ chemin: "liked_posts.html", html: '<html><a href="https://www.instagram.com/p/XYZ/">x</a></html>' }]), "illisible"); // une autre langue
  assert.deepEqual(lireUnExport([{ chemin: "liked_posts.html", html: "<html><body><main></main></body></html>" }]), []);
});

test("on ne trouve que les exports pas encore lus, arrivés depuis au moins 2 minutes, au bon endroit", () => {
  const maison = mkdtempSync(join(tmpdir(), "arrivee-"));
  try {
    const compte = join(maison, "Library/CloudStorage/GoogleDrive-moi@test"), drive = join(compte, "האחסון שלי"); // Drive en hébreu
    const fichier = (chemin: string, ilYa = 10 * 60_000) => {
      mkdirSync(join(chemin, ".."), { recursive: true });
      writeFileSync(chemin, "zip");
      const t = (Date.now() - ilYa) / 1000;
      utimesSync(chemin, t, t);
      return chemin;
    };
    const meta = fichier(join(drive, "Meta Export/instagram-moi-2026-12-05.zip"));
    fichier(join(drive, "Factures/novembre.zip")); // un zip qui n'a rien à voir : jamais ouvert
    fichier(join(drive, "Meta Export/instagram-moi-2026-12-06.zip"), 30_000); // encore en train d'arriver
    fichier(join(drive, "a/b/c/instagram-trop-loin.zip")); // trop profond
    fichier(join(compte, "instagram-2026-12-04.zip")); // à la racine du compte : trouvé aussi
    fichier(join(drive, ".cache/instagram.zip")); // caché
    const telecharge = join(maison, "Downloads/instagram-moi-2026-12-02-XYZ");
    mkdirSync(telecharge, { recursive: true });
    utimesSync(telecharge, (Date.now() - 10 * 60_000) / 1000, (Date.now() - 10 * 60_000) / 1000);
    fichier(join(maison, "Downloads/photos.zip"));

    const r = racines(maison);
    assert.deepEqual(r.map((x) => x.dossier), [compte, join(maison, "Downloads")]);
    const trouves = trouverExports(r, new Set());
    assert.deepEqual(trouves.map((c) => c.chemin).sort(), [meta, telecharge, join(compte, "instagram-2026-12-04.zip")].sort());
    // Déjà lu = plus jamais relu, tant qu'il ne change pas.
    assert.deepEqual(trouverExports(r, new Set(trouves.map((c) => c.cle))), []);
  } finally { rmSync(maison, { recursive: true, force: true }); }
});

test("un dossier que macOS refuse d'ouvrir est signalé, sans arrêter la recherche", { skip: process.getuid?.() === 0 }, () => {
  const maison = mkdtempSync(join(tmpdir(), "arrivee-"));
  const interdit = join(maison, "Downloads");
  try {
    mkdirSync(interdit);
    chmodSync(interdit, 0);
    const bloques: string[] = [];
    assert.deepEqual(trouverExports(racines(maison), new Set(), Date.now(), bloques), []);
    assert.deepEqual(bloques, [interdit]);
  } finally { chmodSync(interdit, 0o755); rmSync(maison, { recursive: true, force: true }); }
});

test("un sujet IA n'est réécrit que si ses posts ont changé", () => {
  assert.equal(memesCodes(["A", "B"], ["B", "A"]), true);
  assert.equal(memesCodes(["A", "B"], ["A", "B", "C"]), false);
  assert.equal(memesCodes(undefined, ["A"]), false);
});

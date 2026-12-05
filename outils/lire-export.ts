// Lit l'export officiel d'Instagram (format HTML, en français) et écrit donnees/posts.json.
// Ne contacte jamais Instagram. N'ouvre que les likes, les enregistrements et les collections.
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export type Post = {
  code: string;
  lien: string;
  type: "post" | "reel";
  auteur: string | null;
  nomAuteur: string | null;
  texte: string | null;
  hashtags: string[];
  aimeLe: string | null;
  enregistreLe: string | null;
  aime: boolean;
  enregistre: boolean;
  collections: string[];
};

export type Bilan = {
  fichiers: string[];
  entreesSansPost: number;
  collectionsVides: string[];
  datesIllisibles: string[];
};

type Source = "aime" | "enregistre" | "collection";
type Noeud = { balise: string; classe: string; enfants: (Noeud | string)[] };
type Champs = { simples: [string, string][]; blocs: [string, Noeud][] };

const FICHIERS: [RegExp, Source][] = [
  [/^liked_posts(_\d+)?\.html$/, "aime"],
  [/^saved_posts(_\d+)?\.html$/, "enregistre"],
  [/^saved_collections(_\d+)?\.html$/, "collection"],
];
const LIEN = /^https:\/\/www\.instagram\.com\/(?:[\w.]+\/)?(p|reels?|tv)\/([\w-]+)/;
const VIDES = new Set(["br", "img", "hr", "input", "meta", "link"]);
const MOIS = ["jan", "fév", "mar", "avr", "mai", "juin", "juil", "aoû", "sep", "oct", "nov", "déc"];
const ENTITES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function sourceDuFichier(chemin: string): Source | null {
  return FICHIERS.find(([motif]) => motif.test(basename(chemin)))?.[1] ?? null;
}

const decoder = (s: string): string =>
  s.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (tout, dec, hex, nom) =>
    dec ? String.fromCodePoint(Number(dec)) : hex ? String.fromCodePoint(parseInt(hex, 16)) : (ENTITES[nom] ?? tout));

/** Arbre du <main> de la page. Une balise mal fermée arrête tout : mieux vaut une erreur que des posts mélangés. */
function enArbre(html: string): Noeud {
  const debut = html.indexOf("<main");
  const fin = html.lastIndexOf("</main>");
  if (debut < 0 || fin < 0) throw new Error("Page sans <main> : ce n'est pas le format d'export attendu.");
  const racine: Noeud = { balise: "", classe: "", enfants: [] };
  const pile = [racine];
  for (const [, ferme, nom, attributs, texte] of html.slice(debut, fin + 7).matchAll(/<(\/?)([a-z]\w*)([^>]*)>|([^<]+)/gi)) {
    const ici = pile.at(-1)!;
    if (texte !== undefined) ici.enfants.push(decoder(texte));
    else if (nom === "br") ici.enfants.push("\n");
    else if (ferme) {
      if (pile.length < 2 || ici.balise !== nom) throw new Error(`Page abîmée : </${nom}> inattendu.`);
      pile.pop();
    } else if (!VIDES.has(nom!) && !attributs!.endsWith("/")) {
      const noeud: Noeud = { balise: nom!, classe: attributs!.match(/class="([^"]*)"/)?.[1] ?? "", enfants: [] };
      ici.enfants.push(noeud);
      pile.push(noeud);
    }
  }
  if (pile.length !== 1) throw new Error("Page coupée : export incomplet.");
  return racine.enfants[0] as Noeud;
}

const texteDe = (n: Noeud | string): string => (typeof n === "string" ? n : n.enfants.map(texteDe).join("")).trim();
const noeuds = (n: Noeud): Noeud[] => n.enfants.filter((e) => typeof e !== "string");

/** Les nœuds qui répondent au test, sans chercher à l'intérieur de ceux déjà trouvés. */
const chercher = (n: Noeud, test: (n: Noeud) => boolean): Noeud[] =>
  noeuds(n).flatMap((e) => (test(e) ? [e] : chercher(e, test)));

/** Lignes d'un tableau : « étiquette : valeur », ou un bloc titré (Propriétaire, Hashtags…). */
function champsDe(n: Noeud): Champs {
  const champs: Champs = { simples: [], blocs: [] };
  for (const ligne of chercher(n, (e) => e.balise === "tr")) {
    const [a, b] = noeuds(ligne);
    if (!a) continue;
    if (b) champs.simples.push([texteDe(a), texteDe(b)]);
    else if (typeof a.enfants[0] === "string") champs.simples.push([a.enfants[0].trim(), a.enfants.slice(1).map(texteDe).join("").trim()]);
    else {
      const titre = chercher(a, (e) => e.balise === "h2")[0];
      if (titre) champs.blocs.push([texteDe(titre), a]);
      else {
        const dedans = champsDe(a);
        champs.simples.push(...dedans.simples);
        champs.blocs.push(...dedans.blocs);
      }
    }
  }
  return champs;
}

const valeur = (c: Champs, nom: string): string | null => c.simples.find(([e, v]) => e === nom && v)?.[1] ?? null;
const bloc = (c: Champs, nom: string): Noeud | undefined => c.blocs.find(([e]) => e === nom)?.[1];
const lienDe = (c: Champs): RegExpMatchArray | null => valeur(c, "URL")?.match(LIEN) ?? null;

const CALIFORNIE = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Los_Angeles", hourCycle: "h23",
  year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric",
});

/** Décalage de la Californie à cet instant, en millisecondes (heure d'été comprise). */
function decalage(instant: number): number {
  const v = Object.fromEntries(CALIFORNIE.formatToParts(instant).map((p) => [p.type, Number(p.value)]));
  return Date.UTC(v.year!, v.month! - 1, v.day!, v.hour!, v.minute!) - instant;
}

/** « déc 02, 2026 1:15 am ». L'export HTML est à l'heure de Californie, pas à celle d'Israël (constaté le 02/12/2026). */
export function lireDate(s: string): string | null {
  const m = s.trim().match(/^(\p{L}+)\.? (\d{1,2}), (\d{4}),? (\d{1,2}):(\d{2})(?::\d{2})? ?([ap])m$/iu);
  const mois = m ? MOIS.findIndex((x) => m[1]!.toLowerCase().startsWith(x)) : -1;
  if (!m || mois < 0) return null;
  const heure = (Number(m[4]) % 12) + (m[6]!.toLowerCase() === "p" ? 12 : 0);
  const mur = Date.UTC(Number(m[3]), mois, Number(m[2]), heure, Number(m[5]));
  return new Date(mur - decalage(mur - decalage(mur))).toISOString();
}

export function lireFichiers(fichiers: { chemin: string; html: string }[]): { posts: Post[]; bilan: Bilan } {
  const posts = new Map<string, Post>();
  const bilan: Bilan = { fichiers: [], entreesSansPost: 0, collectionsVides: [], datesIllisibles: [] };

  const noter = (c: Champs, source: Source, date: string | null, collection: string | null): void => {
    const [, genre, code] = lienDe(c) as unknown as [string, string, string];
    const reel = genre.startsWith("reel");
    const post: Post = posts.get(code) ?? {
      code,
      lien: `https://www.instagram.com/${reel ? "reel" : "p"}/${code}/`,
      type: reel ? "reel" : "post",
      auteur: null, nomAuteur: null, texte: null, hashtags: [],
      aimeLe: null, enregistreLe: null, aime: false, enregistre: false, collections: [],
    };
    const proprietaire = bloc(c, "Propriétaire");
    if (proprietaire) {
      const p = chercher(proprietaire, (e) => e.balise === "table").map(champsDe)[0];
      if (p) {
        post.auteur ??= valeur(p, "Nom de profil");
        post.nomAuteur ??= valeur(p, "Nom");
      }
    }
    post.texte ??= valeur(c, "Légende");
    const tags = bloc(c, "Hashtags");
    if (tags && post.hashtags.length === 0) {
      const feuilles = chercher(tags, (e) => e.classe === "_a6-p" && noeuds(e).length === 0);
      post.hashtags = [...new Set(feuilles.map(texteDe).filter(Boolean))];
    }
    if (source === "aime") {
      post.aime = true;
      post.aimeLe ??= date;
    } else {
      post.enregistre = true;
      if (source === "enregistre") post.enregistreLe ??= date;
      if (collection && !post.collections.includes(collection)) post.collections.push(collection);
    }
    posts.set(code, post);
  };

  for (const { chemin, html } of fichiers) {
    const source = sourceDuFichier(chemin);
    if (!source) continue;
    bilan.fichiers.push(basename(chemin));
    for (const entree of noeuds(enArbre(html))) {
      const pied = noeuds(entree).find((e) => e.classe.includes("_a6-o"));
      const date = pied ? lireDate(texteDe(pied)) : null;
      if (pied && texteDe(pied) && !date) bilan.datesIllisibles.push(texteDe(pied));
      const champs = champsDe(entree);

      if (source !== "collection") {
        if (lienDe(champs)) noter(champs, source, date, null);
        else bilan.entreesSansPost++;
        continue;
      }
      const nom = valeur(champs, "Nom") ?? "Sans nom";
      const contenu = bloc(champs, "Contenu multimédia");
      const medias = contenu ? tableauxDePosts(contenu) : [];
      if (medias.length === 0) bilan.collectionsVides.push(nom);
      for (const m of medias) noter(m, source, null, nom);
    }
  }
  return { posts: [...posts.values()], bilan };
}

/** Dans une collection, chaque post est un tableau imbriqué qui commence par son URL. */
function tableauxDePosts(n: Noeud): Champs[] {
  return noeuds(n).flatMap((e) => {
    if (e.balise === "table") {
      const aSonUrl = chercher(e, (x) => x.balise === "tr").some((l) => noeuds(l)[0]?.enfants[0] === "URL");
      const champs = aSonUrl ? champsDe(e) : null;
      if (champs && lienDe(champs)) return [champs];
    }
    return tableauxDePosts(e);
  });
}

/** Le .zip d'origine, ou le dossier que Safari en tire tout seul. */
export function ouvrirExport(chemin: string): { chemin: string; html: string }[] {
  if (statSync(chemin).isDirectory()) {
    return readdirSync(chemin, { recursive: true, encoding: "utf8" })
      .filter((n) => sourceDuFichier(n))
      .map((n) => ({ chemin: n, html: readFileSync(join(chemin, n), "utf8") }));
  }
  const options = { encoding: "utf8", maxBuffer: 512 * 1024 * 1024 } as const;
  const noms = execFileSync("unzip", ["-Z1", chemin], options).split("\n").filter((n) => sourceDuFichier(n));
  return noms.map((n) => ({ chemin: n, html: execFileSync("unzip", ["-p", chemin, n], options) }));
}

/**
 * Ajoute un nouvel export à ce qu'on a déjà, sans doublon. Un export programmé peut ne couvrir que les derniers jours :
 * rien n'est retiré. Un post déjà connu garde ce qu'on savait, et gagne ce que le nouvel export apporte
 * (un enregistrement de plus, une collection, un texte qui manquait). Les posts connus gardent leur place
 * (relire le même export ne change rien) ; les nouveaux passent devant, les plus récents d'abord. La Galerie trie elle-même par date.
 */
export function fusionner(anciens: Post[], nouveaux: Post[]): { posts: Post[]; ajoutes: string[] } {
  const tous = new Map(anciens.map((p) => [p.code, p]));
  const ajoutes: string[] = [];
  const tot = (a: string | null, b: string | null) => (a && b ? (a < b ? a : b) : a ?? b);
  for (const n of nouveaux) {
    const a = tous.get(n.code);
    if (!a) { tous.set(n.code, n); ajoutes.push(n.code); continue; }
    tous.set(n.code, {
      ...a,
      auteur: a.auteur ?? n.auteur, nomAuteur: a.nomAuteur ?? n.nomAuteur, texte: a.texte ?? n.texte,
      hashtags: a.hashtags.length ? a.hashtags : n.hashtags,
      aime: a.aime || n.aime, enregistre: a.enregistre || n.enregistre,
      aimeLe: tot(a.aimeLe, n.aimeLe), enregistreLe: tot(a.enregistreLe, n.enregistreLe),
      collections: [...new Set([...a.collections, ...n.collections])],
    });
  }
  const date = (p: Post) => p.enregistreLe ?? p.aimeLe ?? "";
  const neufs = ajoutes.map((c) => tous.get(c)!).sort((x, y) => date(y).localeCompare(date(x)));
  return { posts: [...neufs, ...anciens.map((p) => tous.get(p.code)!)], ajoutes };
}

function principal(chemin: string | undefined): void {
  if (!chemin) {
    console.error("Usage : npm run lire -- <export.zip ou dossier>");
    process.exit(1);
  }
  const { posts, bilan } = lireFichiers(ouvrirExport(chemin));
  if (posts.length === 0) {
    console.error("Aucun post trouvé. Il faut un export en HTML, en français, avec les likes et les enregistrements.");
    process.exit(1);
  }
  const dossier = join(dirname(fileURLToPath(import.meta.url)), "..", "donnees");
  mkdirSync(dossier, { recursive: true });
  writeFileSync(join(dossier, "posts.json"), JSON.stringify(posts, null, 2));

  const compte = (test: (p: Post) => unknown) => posts.filter(test).length;
  console.log(`${posts.length} posts (${compte((p) => p.type === "reel")} Reels)`);
  console.log(`  aimés ${compte((p) => p.aime)} · enregistrés ${compte((p) => p.enregistre)} · les deux ${compte((p) => p.aime && p.enregistre)}`);
  console.log(`  avec auteur ${compte((p) => p.auteur)} · avec texte ${compte((p) => p.texte)} · avec hashtags ${compte((p) => p.hashtags.length)}`);
  console.log(`  dans une collection ${compte((p) => p.collections.length)} · collections ${new Set(posts.flatMap((p) => p.collections)).size} (+ ${bilan.collectionsVides.length} vides)`);
  console.log(`  entrées sans post ${bilan.entreesSansPost} · dates illisibles ${bilan.datesIllisibles.length}`, bilan.datesIllisibles.slice(0, 5));
  console.log("  fichiers :", bilan.fichiers.join(", "));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) principal(process.argv[2]);

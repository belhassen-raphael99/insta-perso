// L'arrivée automatique : un nouvel export Instagram dans Google Drive (ou dans Téléchargements) → la Galerie se met à jour seule.
// launchd le lance toutes les heures : ~/Library/LaunchAgents/com.raphael.insta-perso-arrivee.plist
//   node outils/arrivee.ts               un passage complet
//   node outils/arrivee.ts --sans-envoi  tout, sauf la mise en ligne
// Un passage : 1. trouve les exports pas encore lus ; 2. les ajoute à posts.json, sans doublon ;
// 3. s'il y a du nouveau, classe et range seulement le nouveau (Claude), puis met la veille IA à jour ;
// 4. remet en ligne si ça a changé ; 5. prévient.
// Rien de nouveau = rien ne tourne : aucun appel à Claude, aucun envoi. Journal : donnees/arrivee/journal.log
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { fusionner, lireFichiers, ouvrirExport, type Post } from "./lire-export.ts";
import { DONNEES } from "./lots.ts";

const RACINE = join(dirname(fileURLToPath(import.meta.url)), "..");
const ICI = join(DONNEES, "arrivee"), ETAT = join(ICI, "etat.json"), VERROU = join(ICI, "verrou");
const ESSAIS_MAX = 3; // après 3 passages ratés de suite, on arrête d'appeler Claude pour ce lot et on prévient
const CALME = 2 * 60_000; // un fichier modifié il y a moins de 2 minutes est peut-être encore en train d'arriver

type Etat = {
  vus: Record<string, string>; // export déjà lu → quand (ou « illisible »)
  aFaire: boolean; aEnvoyer: boolean; nouveaux: number; essais: number; derniereErreur: string | null; bloques: string[];
};
export type Racine = { dossier: string; profondeur: number; garde: (cheminRelatif: string) => boolean };
export type Candidat = { chemin: string; cle: string };

/**
 * Les exports pas encore vus : un .zip, ou le dossier qu'en tire Safari. Rien qui bouge encore, rien de caché.
 * Un dossier que macOS refuse d'ouvrir à l'agent va dans `bloques` (au lieu de tout arrêter).
 */
export function trouverExports(racines: Racine[], vus: Set<string>, maintenant = Date.now(), bloques: string[] = []): Candidat[] {
  const trouves: (Candidat & { date: number })[] = [];
  const visiter = (r: Racine, dossier: string, niveau: number) => {
    let noms: string[];
    try { noms = readdirSync(dossier); } catch (e) {
      // Refus de macOS = à signaler. Autre erreur (Drive encore en train de se synchroniser…) = on verra dans une heure.
      if (["EPERM", "EACCES"].includes((e as NodeJS.ErrnoException).code ?? "")) bloques.push(dossier);
      return;
    }
    for (const nom of noms) {
      if (nom.startsWith(".")) continue;
      const chemin = join(dossier, nom), rel = relative(r.dossier, chemin);
      let info;
      try { info = statSync(chemin); } catch { continue; }
      const estExport = (info.isFile() && /\.zip$/i.test(nom)) || (info.isDirectory() && /^instagram-/i.test(nom));
      if (estExport) {
        if (!r.garde(rel) || maintenant - info.mtimeMs < CALME) continue;
        const cle = `${chemin}|${info.isFile() ? info.size : "dossier"}|${Math.round(info.mtimeMs)}`;
        if (!vus.has(cle)) trouves.push({ chemin, cle, date: info.mtimeMs });
      } else if (info.isDirectory() && niveau < r.profondeur) visiter(r, chemin, niveau + 1);
    }
  };
  for (const r of racines) if (existsSync(r.dossier)) visiter(r, r.dossier, 1);
  return trouves.sort((a, b) => a.date - b.date).map(({ chemin, cle }) => ({ chemin, cle }));
}

/**
 * Où chercher : chaque compte Google Drive du Mac, et Téléchargements. Dans Drive, le dossier principal porte le nom
 * de la langue du compte (« My Drive », « Mon Drive », en hébreu…) : on part donc du compte entier.
 */
export function racines(maison = homedir()): Racine[] {
  const nuage = join(maison, "Library/CloudStorage");
  let comptes: string[] = [];
  try { comptes = readdirSync(nuage).filter((n) => n.startsWith("GoogleDrive-")); } catch { /* pas de Google Drive */ }
  return [
    // Dans Drive, on n'ouvre qu'un export qui dit d'où il vient : ouvrir un .zip du nuage le télécharge en entier.
    ...comptes.map((n) => ({ dossier: join(nuage, n), profondeur: 4, garde: (rel: string) => /instagram|meta|facebook/i.test(rel) })),
    { dossier: join(maison, "Downloads"), profondeur: 1, garde: (rel: string) => /^instagram-/i.test(rel) },
  ];
}

/** Ce que contient un export : « illisible » s'il n'a pas les pages attendues, ou des liens de posts qu'on ne sait pas lire. */
export function lireUnExport(fichiers: { chemin: string; html: string }[]): Post[] | "illisible" {
  if (!fichiers.length) return "illisible"; // pas de page de likes ni d'enregistrements en HTML (export en JSON ?)
  let posts: Post[];
  try { posts = lireFichiers(fichiers).posts; } catch { return "illisible"; } // pages pas construites comme l'export reçu le 02/12
  if (!posts.length && fichiers.some((f) => /instagram\.com\/(p|reel)\//.test(f.html))) return "illisible"; // une autre langue ?
  return posts; // vide = un export sans aucun like ni enregistrement : normal pour un export quotidien
}

const lireEtat = (): Etat => ({
  vus: {}, aFaire: false, aEnvoyer: false, nouveaux: 0, essais: 0, derniereErreur: null, bloques: [],
  ...(existsSync(ETAT) ? JSON.parse(readFileSync(ETAT, "utf8")) : {}),
});
const ecrireAtomique = (fichier: string, contenu: string) => { writeFileSync(`${fichier}.tmp`, contenu); renameSync(`${fichier}.tmp`, fichier); };
const note = (texte: string) => console.log(`${new Date().toLocaleString("fr-FR", { timeZone: "Asia/Jerusalem" })}  ${texte}`);
function prevenir(texte: string) {
  try { execFileSync("osascript", ["-e", `display notification ${JSON.stringify(texte)} with title "Galerie Instagram"`]); } catch { /* pas d'écran : le journal suffit */ }
}

/** Lit chaque nouvel export et l'ajoute à posts.json. Rend le nombre de posts ajoutés. */
function accueillir(etat: Etat): number {
  const bloques: string[] = [];
  const candidats = trouverExports(racines(), new Set(Object.keys(etat.vus)), Date.now(), bloques);
  if (bloques.join("\n") !== etat.bloques.join("\n")) {
    if (bloques.length) {
      note(`macOS refuse l'accès à : ${bloques.join(", ")}. Réglages Système > Confidentialité et sécurité.`);
      prevenir("Galerie : macOS empêche de lire tes exports Instagram. Détail dans donnees/arrivee/journal.log.");
    }
    etat.bloques = bloques;
  }
  if (!candidats.length) return 0;
  const fichier = join(DONNEES, "posts.json");
  let posts = JSON.parse(readFileSync(fichier, "utf8")) as Post[], ajoutes = 0, change = false;
  for (const c of candidats) {
    let lus: Post[] | "illisible";
    try { lus = lireUnExport(ouvrirExport(c.chemin)); } catch (e) {
      note(`${c.chemin} : pas encore lisible (${(e as Error).message.slice(0, 120)}), nouvel essai au prochain passage.`);
      continue;
    }
    if (lus === "illisible") {
      etat.vus[c.cle] = "illisible";
      note(`${c.chemin} : illisible. Il faut un export en HTML, en français, avec les likes et les enregistrements.`);
      prevenir("Un export Instagram est arrivé, mais pas au bon format (HTML, en français). Rien n'a changé.");
      continue;
    }
    const avant = JSON.stringify(posts), r = fusionner(posts, lus);
    posts = r.posts; ajoutes += r.ajoutes.length; change ||= JSON.stringify(posts) !== avant;
    etat.vus[c.cle] = new Date().toISOString();
    note(`${c.chemin} : ${lus.length} posts lus, ${r.ajoutes.length} nouveaux.`);
  }
  if (change) {
    writeFileSync(join(ICI, "posts-avant.json"), readFileSync(fichier)); // une copie de la version d'avant, au cas où
    ecrireAtomique(fichier, JSON.stringify(posts, null, 2));
    Object.assign(etat, { aFaire: true, aEnvoyer: true, essais: 0, nouveaux: etat.nouveaux + ajoutes });
  }
  return ajoutes;
}

const ETAPES = [
  ["outils/classer.ts", "--modele", "sonnet"], // thème, résumé, mots-clés
  ["outils/rayons.ts", "recettes"], ["outils/rayons.ts", "sport"],
  ["outils/regrouper.ts", "ranger"], ["outils/regrouper.ts", "expliquer"], ["outils/regrouper.ts", "verifier"], // sujets IA touchés
  // La veille IA, après le classement (elle lit les thèmes) : seulement les nouveaux posts IA et les fiches nouvelles. Rien ne s'installe.
  ...["inventaire", "extraire", "fondre", "trier", "verifier", "etats"].map((e) => ["outils/veille.ts", e]),
  // La langue, en dernier pour ne rien retarder : fiches en hébreu des posts en hébreu, traduction française des autres légendes étrangères.
  ["outils/langue.ts", "hebreu"], ["outils/langue.ts", "francais"],
];
const VEILLE = "outils/veille.ts", LANGUE = "outils/langue.ts";

function passage(envoyer: boolean) {
  const etat = lireEtat();
  const sauver = () => ecrireAtomique(ETAT, JSON.stringify(etat, null, 1));
  const ajoutes = accueillir(etat);
  sauver();

  if (etat.aFaire) {
    if (ajoutes) note(`${ajoutes} nouveaux posts : classement et rangement.`);
    // Chaque étape ne traite que ce qui n'est pas encore fait. La première qui échoue arrête la suite, reprise dans une heure.
    const rate = ETAPES.find((etape) => spawnSync(process.execPath, etape, { cwd: RACINE, stdio: "inherit", timeout: 2 * 3600_000 }).status !== 0);
    if (rate) {
      const erreur = `${rate.slice(0, 2).join(" ")} a échoué`;
      etat.essais++;
      if (etat.essais >= ESSAIS_MAX) {
        etat.aFaire = false;
        note(`${erreur}, ${ESSAIS_MAX} fois de suite : arrêt pour ce lot. Relancer à la main : node outils/arrivee.ts --reprendre`);
        prevenir(rate[0] === LANGUE
          ? `Galerie : ${erreur} trois fois. Les nouveaux posts sont classés et en ligne ; certains ne sont pas encore traduits.`
          : rate[0] === VEILLE
          ? `Galerie : ${erreur} trois fois. Les nouveaux posts sont classés et en ligne ; la veille IA n'est pas à jour.`
          : `Galerie : ${erreur} trois fois. Les nouveaux posts sont en ligne, mais pas encore classés.`);
      } else {
        note(`${erreur} (essai ${etat.essais}/${ESSAIS_MAX}) : reprise au prochain passage.`);
        if (etat.derniereErreur !== erreur) prevenir(`Galerie : ${erreur}, nouvel essai dans une heure.`);
      }
      etat.derniereErreur = erreur;
    } else Object.assign(etat, { aFaire: false, essais: 0, derniereErreur: null });
    // Même à moitié classés, les nouveaux posts s'affichent (dans « Derniers enregistrés ») ; le reste suit quand Claude répond.
    etat.aEnvoyer = true;
    sauver();
  }

  if (etat.aEnvoyer && envoyer) {
    const r = spawnSync(process.execPath, ["outils/en-ligne.ts", "--si-change"], { cwd: RACINE, stdio: "inherit", timeout: 30 * 60_000 });
    if (r.status !== 0) {
      note("La mise en ligne a échoué : nouvel essai au prochain passage.");
      if (etat.derniereErreur !== "envoi") prevenir("Galerie : la mise en ligne a échoué, nouvel essai dans une heure.");
      etat.derniereErreur = "envoi";
      return sauver();
    }
    if (etat.nouveaux) {
      prevenir(`${etat.nouveaux} nouveau${etat.nouveaux > 1 ? "x" : ""} post${etat.nouveaux > 1 ? "s" : ""} dans la Galerie.`);
      note(`En ligne : ${etat.nouveaux} nouveaux posts.`);
    }
    Object.assign(etat, { aEnvoyer: false, nouveaux: 0, derniereErreur: etat.derniereErreur === "envoi" ? null : etat.derniereErreur });
    sauver();
  }
}

if (import.meta.main) {
  mkdirSync(ICI, { recursive: true });
  // Un seul passage à la fois.
  if (existsSync(VERROU)) {
    const pid = Number(readFileSync(VERROU, "utf8"));
    try { process.kill(pid, 0); process.exit(0); } catch { /* le passage d'avant s'est arrêté net : on prend la suite */ }
  }
  writeFileSync(VERROU, String(process.pid));
  try {
    // --reprendre : relance le classement d'un lot abandonné après trois échecs.
    if (process.argv.includes("--reprendre") && existsSync(ETAT)) {
      const e = JSON.parse(readFileSync(ETAT, "utf8"));
      ecrireAtomique(ETAT, JSON.stringify({ ...e, aFaire: true, essais: 0 }, null, 1));
    }
    passage(!process.argv.includes("--sans-envoi"));
  } finally { rmSync(VERROU, { force: true }); }
}

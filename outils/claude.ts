// Un appel à Claude, coupé de tout : aucun outil, aucun connecteur, aucun réglage du Mac, dossier vide.
// Les légendes viennent d'inconnus : même si l'une contient des ordres, il n'y a rien à déclencher.
// Seule exception, demandée explicitement (`web`) : chercher et lire des pages web, pour vérifier qu'un outil existe encore.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

export type Reponse<T> = { donnees: T; entree: number; sortie: number };

/** `web` = la recherche et la lecture de pages web seulement (vérifier qu'un outil existe encore). Jamais de fichier ni de commande. */
export function demander<T>(modele: string, consigne: string, message: string, schema: object, web = false): Promise<Reponse<T>> {
  const dossier = mkdtempSync(join(tmpdir(), "insta-claude-"));
  const outils = web ? ["--tools", "WebSearch,WebFetch", "--allowedTools", "WebSearch,WebFetch"] : ["--tools", ""];
  const options = [
    "-p", "--model", modele, "--system-prompt", consigne, "--json-schema", JSON.stringify(schema),
    "--output-format", "json", ...outils, "--strict-mcp-config", "--safe-mode",
    "--disable-slash-commands", "--no-session-persistence",
  ];
  return new Promise<Reponse<T>>((ok, echec) => {
    const p = spawn(join(homedir(), ".local/bin/claude"), options, { cwd: dossier, timeout: 10 * 60_000 });
    let sortie = "", erreurs = "";
    p.stdout.on("data", (d) => (sortie += d));
    p.stderr.on("data", (d) => (erreurs += d));
    p.on("error", echec);
    p.on("close", (code) => {
      try {
        const r = JSON.parse(sortie);
        if (r.is_error || !r.structured_output) throw new Error(String(r.result ?? r.subtype).slice(0, 300));
        const u = r.usage;
        ok({
          donnees: r.structured_output as T,
          entree: u.input_tokens + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0),
          sortie: u.output_tokens,
        });
      } catch (e) {
        echec(new Error(`Claude n'a pas répondu correctement (code ${code}) : ${(e as Error).message} ${erreurs.slice(0, 300)}`));
      }
    });
    p.stdin.end(message);
  }).finally(() => rmSync(dossier, { recursive: true, force: true }));
}

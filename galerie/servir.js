// Ce que les adresses /api répondent, à partir des posts déjà préparés. Ni fichier ni réseau ici :
// le serveur du Mac (serveur.ts) et la fonction Vercel (fonction-vercel.js) s'en servent tous les deux.
// En JavaScript simple pour que Vercel le lise tel quel.

export const PAR_PAGE = 60;

/** Pour chercher sans se soucier des accents, des majuscules, des voyelles hébraïques ni des marques de sens invisibles. */
export const plat = (t) => t.normalize("NFD").replace(/[̀-֑ͯ-ֽֿ-ׇ‎‏⁦-⁩]/g, "").toLowerCase().replace(/[’׳]/g, "'");

/**
 * @param {{ carte: { code: string, theme: string, outil: string | null, enregistre: boolean }, foin: string }[]} entrees
 *   les posts, les plus récents d'abord ; `foin` = tout leur texte passé par plat()
 */
export function servir(entrees) {
  const parCode = new Map(entrees.map((e) => [e.carte.code, e.carte]));
  const page = (liste, n) => ({
    nombre: liste.length,
    posts: liste.slice(n * PAR_PAGE, (n + 1) * PAR_PAGE).map((e) => e.carte),
    suite: liste.length > (n + 1) * PAR_PAGE,
  });
  return {
    /** Les posts d'un thème (ou tous), un outil en particulier, ou seulement ceux enregistrés. Les plus récents d'abord. */
    lister: ({ theme = "", outil = "", enregistres = false, n = 0 }) =>
      page(entrees.filter(({ carte: c }) => (!theme || c.theme === theme) && (!outil || c.outil === outil) && (!enregistres || c.enregistre)), n),
    /** Tous les mots demandés, dans la légende, le résumé, le compte, la collection ou l'outil. */
    chercher: (q, n = 0) => {
      const mots = plat(q).split(/\s+/).filter(Boolean);
      return page(mots.length ? entrees.filter((e) => mots.every((m) => e.foin.includes(m))) : [], n);
    },
    post: (code) => parCode.get(code) ?? null,
  };
}

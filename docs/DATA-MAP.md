# DATA-MAP — insta-perso

| Donnée | Classification | Origine | Stockée où | Qui y accède | Rétention |
|---|---|---|---|---|---|
| Lien, auteur, date d'un post aimé ou enregistré | Perso | Export officiel | `donnees/posts.json` | Raphael | Tant que le projet vit |
| Nom des collections | Perso | Export officiel | `donnees/posts.json` | Raphael | Idem |
| Texte et hashtags d'un post | Perso | Export officiel | `donnees/posts.json` | Raphael | Idem |
| Thème, résumé, mots-clés | Perso | Analyse par Claude Code | `donnees/` | Raphael | Idem |
| Exports programmés (likes, enregistrements) | Perso | Meta, chaque jour | Google Drive de Raphael | Raphael, Google | Tant qu'il ne les efface pas de Drive |
| Suivi de l'arrivée (exports déjà lus, journal, copie de `posts.json` d'avant le dernier ajout) | Perso | `outils/arrivee.ts` | `donnees/arrivee/` | Raphael | Écrasé à chaque ajout |
| Inventaire de son Mac (skills, plugins, connecteurs, serveurs MCP, outils installés) | Perso | `outils/veille.ts inventaire` | `donnees/veille/inventaire.json` | Raphael | Refait à chaque inventaire |
| Veille IA (choses citées par les posts IA, tri pour lui, vérification web, état) | Perso | `outils/veille.ts`, Claude (relancé par l’agent horaire après chaque arrivage) | `donnees/veille/` | Raphael ; **en ligne depuis le 06/12** avec la Galerie (ouverte à tous) | Tant que le projet vit |

- **L'analyse passe par Claude** : le texte et l'auteur des posts sont envoyés à Anthropic au moment du classement. Le reste ne quitte pas le Mac.
- **Le reste de l'export n'est pas lu** : le lecteur ouvre seulement les fichiers des likes, des enregistrements et des collections, dans le .zip ou dans le dossier que Safari en tire. Les messages privés ne sont jamais ouverts.
- **Pas de sauvegarde** : `donnees/` est hors de git et hors d'iCloud. En cas de perte, refaire un export et relancer le lecteur.
- **Goûts = données révélatrices** (religion, santé, opinions). La note disait : à protéger par une vraie connexion si le projet passe en ligne.
- **05/12/2026 : en ligne, ouverte à tous, par choix de Raphael** (https://insta-perso.vercel.app), après avertissement : ses enregistrements privés deviennent visibles, et les légendes complètes d'environ 290 autres comptes sont republiées. Garde-fous : non indexée (`robots.txt` + `X-Robots-Tag`), données envoyées du Mac à Vercel par `outils/en-ligne.ts`, **jamais dans git** (dépôt GitHub public = code seul).
- **05/12/2026 : arrivée automatique.** L'export programmé passe par le Google Drive de Raphael : ses likes et enregistrements sont donc aussi stockés chez Google. Le Mac ne fait que lire ; il n'écrit rien dans Drive. Seuls les nouveaux posts partent chez Anthropic pour être classés.
- **05/12/2026 : veille IA, sur le Mac seulement.** Les choses que citent ses posts IA (skills, outils, modèles…) sont triées pour lui et comparées à ce qu'il a déjà. L'inventaire de son Mac et la liste de ses skills partent chez Anthropic avec la consigne du tri ; la vérification web envoie seulement des noms d'outils et des liens écrits dans les posts. Mise en ligne le 06/12 : voir ci-dessous. Rien n'est installé par la veille.
- **06/12/2026 : veille IA en ligne** (sa demande : « crée un lien vercel »). Les 672 fiches partent avec la Galerie, ouverte à tous et non indexée : ce qu’est chaque chose, pourquoi elle est bonne pour lui (écrit d’après son profil, qui cite son métier et ses projets), et les noms de ses outils cités en « déjà chez toi » ou « proche ». L’inventaire complet du Mac et son profil (`profil.json`) restent sur le Mac. Le fichier brut n’est pas téléchargeable : seule la fonction `/api/veille.json` répond.

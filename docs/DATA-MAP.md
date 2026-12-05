# DATA-MAP — insta-perso

| Donnée | Classification | Origine | Stockée où | Qui y accède | Rétention |
|---|---|---|---|---|---|
| Lien, auteur, date d'un post aimé ou enregistré | Perso | Export officiel | `donnees/posts.json` | Raphael | Tant que le projet vit |
| Nom des collections | Perso | Export officiel | `donnees/posts.json` | Raphael | Idem |
| Texte et hashtags d'un post | Perso | Export officiel | `donnees/posts.json` | Raphael | Idem |
| Thème, résumé, mots-clés | Perso | Analyse par Claude Code | `donnees/` | Raphael | Idem |
| Exports programmés (likes, enregistrements) | Perso | Meta, chaque jour | Google Drive de Raphael | Raphael, Google | Tant qu'il ne les efface pas de Drive |
| Suivi de l'arrivée (exports déjà lus, journal, copie de `posts.json` d'avant le dernier ajout) | Perso | `outils/arrivee.ts` | `donnees/arrivee/` | Raphael | Écrasé à chaque ajout |

- **L'analyse passe par Claude** : le texte et l'auteur des posts sont envoyés à Anthropic au moment du classement. Le reste ne quitte pas le Mac.
- **Le reste de l'export n'est pas lu** : le lecteur ouvre seulement les fichiers des likes, des enregistrements et des collections, dans le .zip ou dans le dossier que Safari en tire. Les messages privés ne sont jamais ouverts.
- **Pas de sauvegarde** : `donnees/` est hors de git et hors d'iCloud. En cas de perte, refaire un export et relancer le lecteur.
- **Goûts = données révélatrices** (religion, santé, opinions). La note disait : à protéger par une vraie connexion si le projet passe en ligne.
- **05/12/2026 : en ligne, ouverte à tous, par choix de Raphael** (https://insta-perso.vercel.app), après avertissement : ses enregistrements privés deviennent visibles, et les légendes complètes d'environ 290 autres comptes sont republiées. Garde-fous : non indexée (`robots.txt` + `X-Robots-Tag`), données envoyées du Mac à Vercel par `outils/en-ligne.ts`, **jamais dans git** (dépôt GitHub public = code seul).
- **05/12/2026 : arrivée automatique.** L'export programmé passe par le Google Drive de Raphael : ses likes et enregistrements sont donc aussi stockés chez Google. Le Mac ne fait que lire ; il n'écrit rien dans Drive. Seuls les nouveaux posts partent chez Anthropic pour être classés.

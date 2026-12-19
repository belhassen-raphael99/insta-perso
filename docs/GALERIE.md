# La vraie Galerie (go de Raphael le 03/12/2026)

Part de la maquette choisie, `outils/maquettes/galerie.*` (mur de couvertures, Optima, papier clair). Sans framework ni dépendance.
Adresse : http://localhost:4777 (la page de l'essai passe à `/essai`, les maquettes restent à `/maquettes`).

**Fichiers** : `galerie/serveur.ts` (adresses, sécurité) · `galerie/donnees.ts` + test (données, recherche, sans réseau) · `galerie/public/` (index.html, style.css, app.js, outils.js, couvertures.js, photos.js, rubans.js).

**Adresses dans la page**
- `#/` tout mélangé · `#/ia/<famille>` les 102 sujets · `#/cuisine/<moment>/<plat>` · `#/sport/abdos|anneaux|autres`
- `#/themes` les 21 thèmes avec leur nombre · `#/theme/<cle>/<outil>` tous les posts d'un thème · `#/derniers` · `#/chercher/<mots>`
- fiches : `#/sujet/<id>` · `#/recette/<code>` · `#/seance/<code>` · `#/post/<code>`

- coach : `#/coach` la dernière séance du coach (lien dans le rayon Sport, absent tant qu'aucune séance n'existe)

**Données envoyées** : `/api/bibliotheque.json` (sujets, recettes, sport, compte des thèmes, et les posts qu'ils citent) ; les autres posts par pages de 60 : `/api/posts.json?theme=&outil=&page=`, `/api/recherche.json?q=&page=`, `/api/post.json?code=`.

La séance du coach : `/api/coach.json` (404 tant que `donnees/coach/seance.json` n'existe pas).

**Coach de sport (19/12/2026)** : `node outils/coach.ts seance [--minutes 30] [--envie "abdos"] [--materiel tapis,anneaux,chaise]`.
- Écrit `donnees/regroupement/exercices.jsonl` (exercices relevés dans les légendes, avec l'extrait qui le prouve), `donnees/coach/seance.json` (la dernière, celle que la page montre) et `donnees/coach/seances.jsonl` (toutes, pour varier).
- Le code vérifie chaque séance (`verifier`) : 45 minutes au plus tout compris, exercices pris dans les posts, mouvement hors posts seulement à l'échauffement et aux étirements et toujours marqué, matériel disponible.
- Matériel supposé chez Raphael tant qu'il ne dit pas autre chose : tapis, anneaux, chaise.
- La page s'ouvre sur `galerie/public/coach.js`. Un post en hébreu garde ses noms d'exercices en hébreu.
- L'agent de l'heure (`arrivee.ts`) ne compose pas de séance : `coach.ts seance` relève lui-même les nouveaux posts de sport avant de composer.

**Règles d'affichage**
- Un post sans texte : « Pas de texte dans l'export », jamais un résumé deviné.
- Anneaux : aucun post Instagram. On le dit, puis on montre les séances `anneaux-possible` comme « faisables aux anneaux ».
- Texte mot à mot = la légende, ligne par ligne, `dir="auto"`. Jamais interprétée comme du HTML.
- L'intégration officielle du post ne se charge qu'au clic de Raphael. **Claude ne la teste pas** (aucune navigation automatique sur Instagram).

**En ligne (05/12/2026)** : https://insta-perso.vercel.app, ouverte à tous, non indexée. `node outils/en-ligne.ts` prépare `donnees/en-ligne/` (page, fonction `api/galerie.js`, instantané des données) et l'envoie en production. Les mêmes réponses qu'en local : `galerie/servir.js` sert aux deux. Le projet Vercel n'est pas relié à GitHub : un push ne déploie rien.

**Mise à jour seule (05/12/2026)** : quand de nouveaux posts arrivent, `outils/arrivee.ts` relance `en-ligne.ts --si-change` (envoi seulement si la page ou les données ont changé). Le serveur du Mac relit les données quand elles changent (vérifié au plus toutes les 5 s) ; un changement de code demande toujours de le redémarrer.

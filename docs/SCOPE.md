# SCOPE — insta-perso

**Problème** : j'ai aimé ou enregistré 7 668 posts Instagram, et je ne les retrouve jamais.

**Priorités données par Raphael le 02/12/2026**
1. IA, code, automatisation. Plusieurs posts sur la même chose = une seule explication, qui garde ce que chacun ajoute. Doublons retirés.
2. Recettes, en visuel : occasion (Shabbat…) → type de plat → recette. Petit aperçu du post, lien, texte mot à mot.
3. Un post enregistré arrive tout seul sur la plateforme.
4. Sport (ajouté le 03/12) : un rayon abdos et un rayon anneaux de gymnastique, depuis Instagram et Facebook.

5. Coach de sport (ajouté le 19/12) : des séances faites des exercices de ses posts de sport, chez lui, 45 minutes au plus échauffement et étirements compris. Chaque exercice renvoie à son post ; ce qui ne vient d'aucun post est signalé.

**Dans la v1**
- Lire l'export officiel : une seule liste, sans doublon, des posts aimés et enregistrés.
- Classer par thème à partir de ce que l'export contient : auteur, collection, date, et texte s'il y en a.
- Résumer **uniquement** les posts qui ont un texte dans l'export.
- Afficher : carte des thèmes, page d'un thème, fiche d'un post, recherche par mots, évolution des goûts.

**Hors périmètre**
- Toute collecte automatique sur Instagram (interdite par leurs règles).
- Le son des Reels.
- (La mise en ligne était hors périmètre : Raphael l'a demandée le 05/12/2026, voir DATA-MAP.md.)

**Arrivée des nouveaux posts : construite le 05/12/2026** (son go : « Oui, lance »)
- Choisi : export officiel programmé par Meta vers son Google Drive (likes + enregistrements, HTML, français). Un agent du Mac (`outils/arrivee.ts`, lancé toutes les heures par launchd) lit chaque nouvel export, n'ajoute que les nouveaux posts, ne fait classer que ceux-là, puis remet la Galerie en ligne.
- Écartés : bouton « Enregistrer » (aucune API officielle) ; partage en message vers un 2e compte professionnel (demande une app Meta publiée et une adresse publique, et ne donne que le lien).

**Accès** : le compte Instagram appartient à Raphael, qui demande l'export lui-même. Aucun autre compte.

**Contraintes** : 0 ₪, sur le Mac, pas de calcul lourd. Interface en français, contenus en français, hébreu et anglais.

**C'est fini quand** : tous les posts de l'export sont visibles et classés, et Raphael retrouve un post précis en moins de 10 secondes.

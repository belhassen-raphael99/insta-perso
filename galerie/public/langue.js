// Les mots de la fiche d'un post, dans sa langue : un post en hébreu a sa fiche en hébreu, de droite à gauche ; tous les autres l'ont en français.
// Les rayons, les sujets IA et la veille mêlent des posts de plusieurs langues : ils restent en français.
const FR = {
  locale: "fr-FR", sens: "ltr", par: "par ", Par: "Par ", pour: "Pour ", et: ", ",
  garde: (enregistre, jour) => `Post ${enregistre ? "enregistré" : "aimé"} le ${jour}`, dansTheme: ", dans ",
  ouvrir: "Ouvrir sur Instagram", copier: "Copier le texte", copie: "Copié", copieRefusee: "Copie refusée par le navigateur", voir: "Voir le post en petit", retour: "Retour au mur",
  motAMot: "Mot à mot", pasDeTexte: "Pas de texte dans l’export d’Instagram pour ce post.", pasDeTexteCourt: "Pas de texte dans l’export.", postDe: (auteur) => `Post de @${auteur}`,
  enFrancais: "En français", traduit: "Traduit par Claude, d’après la légende seulement. Le texte d’origine est juste en dessous.", origine: "Texte d’origine",
  recetteAilleurs: ["La recette est dans la vidéo ou les images. ", "Le texte du post ne la contient pas."], doubleRecette: "Tu avais gardé cette recette deux fois. Une seule est montrée.",
  exercices: "Exercices", faisable: ["Faisable aux anneaux. ", "Ce post ne montre pas d’anneaux, mais ses exercices peuvent s’y faire."], faisableCourt: "Faisable aux anneaux",
  exercicesAilleurs: ["Les exercices sont dans la vidéo. ", "Le texte du post ne les donne pas."], doubleSeance: "Tu avais gardé cette séance deux fois. Une seule est montrée.", memeRayon: "Dans le même rayon",
  dejaExplique: "Déjà expliqué avec d’autres posts : ", tousSur: (outil) => `Tous tes posts sur ${outil}`,
  cats: {
    salade: "Salades et entrées", poisson: "Poissons", viande: "Viandes", poulet: "Poulet", legume: "Riz, pâtes et légumes",
    pain: "Hallot et pains", sauce: "Sauces et marinades", sucre: "Desserts et douceurs", menu: "Menus complets",
  },
  moments: { s: "Shabbat", r: "Roch Hachana", p: "Pessah", e: "Goûters et école", q: "Tous les jours" },
  sport: { abdos: "Abdos", anneaux: "Anneaux de gymnastique", autres: "Autres exercices" },
  themes: {},
};
const HE = {
  locale: "he-IL", sens: "rtl", par: "מאת ", Par: "מאת ", pour: "מתאים ל: ", et: ", ",
  garde: (enregistre, jour) => `${enregistre ? "הפוסט נשמר" : "סימנת לייק"} ב־${jour}`, dansTheme: ", בנושא ",
  ouvrir: "לפתוח באינסטגרם", copier: "להעתיק את הטקסט", copie: "הועתק", copieRefusee: "הדפדפן חסם את ההעתקה", voir: "לראות את הפוסט בקטן", retour: "חזרה לקיר",
  motAMot: "מילה במילה", pasDeTexte: "אין טקסט לפוסט הזה בייצוא של אינסטגרם.", pasDeTexteCourt: "אין טקסט בייצוא.", postDe: (auteur) => `פוסט של @${auteur}`,
  enFrancais: "", traduit: "", origine: "",
  recetteAilleurs: ["המתכון נמצא בסרטון או בתמונות. ", "הוא לא כתוב בטקסט של הפוסט."], doubleRecette: "שמרת את המתכון הזה פעמיים. רק אחד מוצג.",
  exercices: "תרגילים", faisable: ["אפשר לבצע בטבעות. ", "הפוסט לא מראה טבעות, אבל את התרגילים שלו אפשר לעשות גם עליהן."], faisableCourt: "אפשר בטבעות",
  exercicesAilleurs: ["התרגילים נמצאים בסרטון. ", "הם לא כתובים בטקסט של הפוסט."], doubleSeance: "שמרת את האימון הזה פעמיים. רק אחד מוצג.", memeRayon: "באותו מדף",
  dejaExplique: "כבר מוסבר יחד עם פוסטים אחרים: ", tousSur: (outil) => `כל הפוסטים שלך על ${outil}`,
  cats: {
    salade: "סלטים ומנות ראשונות", poisson: "דגים", viande: "בשר", poulet: "עוף", legume: "אורז, פסטה וירקות",
    pain: "חלות ולחמים", sauce: "רטבים ומרינדות", sucre: "קינוחים ומתוקים", menu: "תפריטים מלאים",
  },
  moments: { s: "שבת", r: "ראש השנה", p: "פסח", e: "ארוחת עשר ובית ספר", q: "יום־יום" },
  sport: { abdos: "בטן", anneaux: "טבעות התעמלות", autres: "תרגילים אחרים" },
  themes: {
    code: "בינה מלאכותית לתכנות", img: "תמונות וסרטונים בבינה מלאכותית", auto: "בינה מלאכותית ואוטומציות", dev: "פיתוח וקוד", des: "עיצוב אתרים",
    biz: "עסקים ושיווק", job: "לימודים ותעסוקה", arg: "כסף והשקעות", tech: "אפליקציות, מק וגאדג׳טים", jud: "יהדות", mem: "צבא וזיכרון",
    actu: "ישראל וחדשות", cui: "בישול ומתכונים", resto: "מסעדות ומקומות", voy: "טיולים ובילויים", fam: "תינוקות, ילדים ומשפחה",
    mai: "בית, אופנה וקניות", sport: "ספורט ובריאות", hum: "הומור ובידור", insp: "זוגיות והשראה", autre: "שונות", vide: "פוסטים בלי טקסט",
  },
};

/** Les mots d'une fiche : `x` est un post, une recette ou une séance (tous portent `langue`). */
export const mots = (x) => (x?.langue === "he" ? HE : FR);
/** Ce qu'on pose sur l'élément qui porte la fiche, pour qu'elle se lise dans son sens. */
export const sens = (x) => (x?.langue === "he" ? { lang: "he", dir: "rtl" } : {});

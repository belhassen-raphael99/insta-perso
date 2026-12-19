import assert from "node:assert/strict";
import { test } from "node:test";
import type { Post } from "./lire-export.ts";
import { langueDe, suresFrancais, suresHebreu } from "./langue.ts";

const post = (code: string, texte: string) => ({ code, texte }) as unknown as Post;

test("un post est en hébreu quand sa légende l'est, sans se laisser tromper par les hashtags, les comptes et les liens", () => {
  assert.equal(langueDe("חלה רכה לשבת, מתכון קל"), "he");
  assert.equal(langueDe("חלה לשבת 🍞 #challah #shabbat #baking @some_very_long_account https://example.com/a/long/link"), "he");
  assert.equal(langueDe("אוטומציה ב-n8n עם Claude"), "he");
  assert.equal(langueDe("Best challah recipe ever #חלה #שבת"), "fr");
  assert.equal(langueDe("Gâteau au chocolat"), "fr");
  assert.equal(langueDe("🔥🔥🔥"), "fr");
  assert.equal(langueDe(null), "fr");
});

test("une fiche en hébreu douteuse n'est pas gardée", () => {
  const lot = [post("A", "א"), post("B", "ב"), post("C", "ג"), post("D", "ד"), post("E", "ה")];
  const titres = new Map([["B", "Halla"], ["C", "Salade"], ["D", "Poulet"]]);
  assert.deepEqual(suresHebreu(lot, titres, [
    { n: 0, resume: "סיכום קצר", titre: "כותרת שלא ביקשו" }, // pas de titre demandé : il est retiré
    { n: 1, resume: null, titre: "חלה" },
    { n: 2, resume: "סלט", titre: null }, // titre demandé, pas rendu
    { n: 3, resume: "Poulet rôti", titre: "עוף" }, // résumé pas en hébreu
    { n: 4, resume: "א", titre: null }, { n: 4, resume: "ב", titre: null }, // deux fois
    { n: 9, resume: "ט", titre: null }, // hors du lot
  ]), [{ code: "A", resume: "סיכום קצר", titre: null }, { code: "B", resume: null, titre: "חלה" }]);
});

test("une traduction douteuse n'est pas gardée, et une légende déjà en français n'en a pas", () => {
  const anglais = "Ten minute core workout at home. Plank for 45 seconds, then fifteen leg raises.";
  const lot = [post("A", anglais), post("B", "Gâteau au chocolat sans farine"), post("C", anglais), post("D", anglais), post("E", anglais), post("F", anglais), post("G", "Wow")];
  assert.deepEqual(suresFrancais(lot, [
    { n: 0, francais: false, texte: " Séance de gainage de dix minutes à la maison. Planche 45 secondes, puis quinze relevés de jambes. " },
    { n: 1, francais: true, texte: null },
    { n: 2, francais: false, texte: "Gainage." }, // résumée
    { n: 3, francais: false, texte: null }, // pas traduite
    { n: 4, francais: false, texte: "אימון בטן של עשר דקות בבית, פלאנק ואז הרמות רגליים, חמש עשרה חזרות." }, // pas en français
    { n: 5, francais: true, texte: "Une traduction alors que la légende serait déjà en français." }, // réponse incohérente
    { n: 6, francais: false, texte: "Waouh" }, // trop courte pour juger sa longueur : gardée
  ]), [
    { code: "A", texte: "Séance de gainage de dix minutes à la maison. Planche 45 secondes, puis quinze relevés de jambes." },
    { code: "B", texte: null },
    { code: "G", texte: "Waouh" },
  ]);
});

// Photos d'ambiance, licence Unsplash (gratuite, https://unsplash.com/license). Affichées depuis Unsplash, pas copiées sur le Mac.
// Ce ne sont PAS les photos des posts. Une photo ne va que sur un titre qu'elle peut illustrer ; sinon la couverture est en lettres.
// [numéro, auteur, page, rayon, titres qui lui vont]
const HALLA = /hall[ao]|tress/i, ROTI = /r[ôo]ti|asado|[ée]paule|viandes/i, POULET = /^(?!.*(boulettes|sandwich|riz au|nuggets)).*(poulet|pilons|cuisses)/i;
const GATEAU = /brownie|g[âa]teau au choco|marbré|roulé au choco|desserts/i, PATES = /p[âa]tes|gnocchi/i, TABLE = /^(?!.*semaine).*(menu|shabbat|f[êe]te|roch|pessah)/i;
const VERTE = /^(?!.*(aubergine|carott|pommes de terre|olives|lentille|mangue|c[ée]leri|betterave|cuite)).*(salade|laitue|iceberg|verte|taboul|grenade)/i;
const ABDOS = /abdo|core|gainage|ventre|hiit|calisth|poign[ée]es/i, POMPES = /pompe|pectora/i;
const PHOTOS = [
  ["1609970957077-6baa39b4a749", "svebar15", "y60g_hGnKQM", "pain", HALLA],
  ["1620416328855-f56e4e98637b", "megxallen", "oQpvta3hD2g", "pain", HALLA],
  ["1552302094-91d111d7aad0", "evgenit", "mXOlDLaInFs", "pain", HALLA],
  ["1609970774353-3e2ee33d8cb3", "svebar15", "qDpKehCEs1Y", "pain", HALLA],
  ["1614380104758-bfdc76b6bf4a", "shyshkina", "x8UjYjIRDRs", "pain", HALLA],
  ["1609970965434-2b3ac9118476", "svebar15", "M7bYIVKrDJQ", "pain", HALLA],
  ["1629321962567-e15cd77bb5ec", "sfkopstein", "wn8L0Exu3v8", "pain", HALLA],
  ["1557735637-76a1ca3c00be", "moniqa", "mJS5i0N4seM", "pain", HALLA],
  ["1689343118010-047c2b4f44d8", "nruedisueli", "NwGdGFuJcOI", "pain", /brioche/i],
  ["1542528406-f04308dcf0a1", "louishansel", "fg5DDCrybjA", "salade", VERTE],
  ["1749280446363-0da74cde0e75", "gaiacoffee", "eKq-XfBf3WA", "salade", VERTE],
  ["1512621776951-a57141f2eefd", "annapelzer", "IGfIGP5ONV0", "salade", VERTE],
  ["1600335895229-6e75511892c8", "luisabrimble", "2RrBE90w0T8", "salade", /\d+ (salades|id)/i],
  ["1547496502-affa22d38842", "yoavaziz", "AiHJiRCwB3w", "salade", VERTE],
  ["1540420773420-3366772f4999", "nadineprimeau", "-ftWfohtjNw", "salade", VERTE],
  ["1568158879083-c42860933ed7", "nadineprimeau", "FfLlgRfL5l8", "salade", VERTE],
  ["1511690743698-d9d85f2fbf38", "edgarraw", "4Q_xlBOaCso", "salade", /grenade|pomme verte|deux pommes|f[êe]te/i],
  ["1445979323117-80453f573b71", "yvonn3my", "xKSRpUH0VZo", "viande", /cubes|mijot|pkeila|asado/i],
  ["1608500218987-0f2b3be34b47", "nate_dumlao", "gbtQfadV5qY", "viande", /l[ée]gumes|boulettes|mijot/i],
  ["1588168333986-5078d3ae3976", "justusmenke", "62XLglIrTJc", "viande", /r[ôo]ti|entrec/i],
  ["1766589152485-9aafd9812a19", "diegoarenasderodrigo", "V65tvNj3GXI", "viande", /asado|viandes/i],
  ["1529692236671-f1f6cf9683ba", "joseignaciopompe", "s-Z-h0fEiBM", "viande", ROTI],
  ["1760462898692-a3d8c077ddd9", "jax969", "cwpbuelzjJU", "viande", ROTI],
  ["1594041680534-e8c8cdebd659", "foodiman", "Et1rVF1YJe8", "viande", /r[ôo]ti.*pommes de terre/i],
  ["1608877907149-a206d75ba011", "__menglong", "2NmWZAX98Pk", "viande", /(r[ôo]ti|entrec).*pommes de terre/i],
  ["1518492104633-130d0cc84637", "tjsocoz", "Bs_4ce9_w0I", "poulet", POULET],
  ["1594221708779-94832f4320d1", "hayleyryczek", "HQ22vVXhWcc", "poulet", POULET],
  ["1606728035253-49e8a23146de", "purzlbaum", "4qJlXK4mYzU", "poulet", POULET],
  ["1762154194962-cccc677be031", "tad_higuchi", "wDtErSkmevs", "poulet", /pilons|cuisses/i],
  ["1598103442097-8b74394b95c6", "anshu18", "BhnZwPW_tIc", "poulet", POULET],
  ["1768238907887-023b7ac9f450", "antomeneghini", "mlQ2_HrjccU", "poulet", POULET],
  ["1556913241-def7c10b821d", "sheri_silver", "sGHcnBJZCiw", "poulet", /nuggets|schnitzel/i],
  ["1519708227418-c8fd9a32b7a2", "_carolineattwood", "bpPTlXWTOvg", "poisson", /^saumon/i],
  ["1560717845-968823efbee1", "micheile", "t05q7TZObzc", "poisson", /^saumon/i],
  ["1712334562767-5d366d0c40d9", "snichols8", "V0TUKexdlb4", "poisson", /^saumon/i],
  ["1771384552858-feb0574f958d", "jon__kelvin", "fahnPDK0GQA", "poisson", /^saumon/i],
  ["1580959375944-abd7e991f971", "jenandjoon", "gwBcamFtPr4", "poisson", /cr[ée]meux/i],
  ["1777891257688-cdf5c386bbb2", "husien_bisky1", "-AlYYc8JRAs", "sauce", /sauce/i],
  ["1591299177061-2151e53fcaea", "nicubarbaros", "FBbGyco88GU", "sauce", /sauces/i],
  ["1563599175592-c58dc214deff", "jonathanborba", "YRg1q2qCq8A", "sauce", /marinades/i],
  ["1605807646983-377bc5a76493", "umeshsonii", "LDnmyOaA-ew", "sucre", GATEAU],
  ["1517427294546-5aa121f68e8a", "willecholz", "P_l1bJQpQF0", "sucre", GATEAU],
  ["1768260731727-275f15ed2556", "hybridstorytellers", "6iNHI8joSH0", "sucre", GATEAU],
  ["1642589077626-95702d0b9322", "pafuxu", "GqIOOPV_ung", "sucre", GATEAU],
  ["1602351447937-745cb720612f", "__kaouther_", "hcEDfkiVmMI", "sucre", GATEAU],
  ["1623660053975-cf75a8be0908", "tetiana_bykovets", "TzN2odwnesg", "sucre", /chocolat/i],
  ["1777647322811-af273ac27c29", "arwen42", "pxlY9fABKI0", "sucre", /chocolat|coulant/i],
  ["1499636136210-6f4ee915583e", "foodess", "OfdDiqx8Cz8", "sucre", /cookie/i],
  ["1506184341422-6cc152ae474b", "pamslens", "mo7y6AO_r5I", "sucre", /cookie/i],
  ["1620980776848-84ac10194945", "xxii", "p6OLZPnq810", "sucre", /framboise|desserts/i],
  ["1457666134378-6b77915bd5f2", "pablomerchanm", "0nT08Z-MhiE", "sucre", /desserts/i],
  ["1777333033313-e6d72e7fadc5", "brelynkk", "0CHWRa_ZqJ4", "legume", /p[âa]tes ros/i],
  ["1546549032-9571cd6b27df", "brunabranco", "t8hTmte4O_g", "legume", PATES],
  ["1608897013039-887f21d8c804", "tasikola_pl", "0y6eMd8vevA", "legume", /p[âa]tes ros/i],
  ["1766706519060-d44bd9dc50f7", "raaminka", "j6C7XUec100", "legume", /p[âa]tes à/i],
  ["1688437307687-fe226bddfab1", "zaccain", "HCFqhYC_Hvw", "menu", TABLE],
  ["1606660023296-81d67734170a", "heftiba", "16SJwUFgWCw", "menu", TABLE],
  ["1547573854-74d2a71d0826", "skv_creates", "Q_Moi2xjieU", "menu", TABLE],
  ["1536392706976-e486e2ba97af", "mfe1", "fb0_wj2MZk4", "menu", TABLE],
  ["1688437307658-23a1039d9634", "zaccain", "X-LuIwDPeIo", "menu", TABLE],
  ["1731481382640-4859340396a7", "mounishraja", "PyL-lApI1F8", "menu", TABLE],
  ["1515767469761-7dfe9419dd67", "alexandermils", "7xtcz4IDs50", "menu", /roch|tichri/i],
  ["1601986313624-28c11ac26334", "karolismili", "eoVdk1z4ihI", "sport", ABDOS],
  ["1606335542817-8ac3209c8be9", "lollish", "AtdV93HiBYg", "sport", ABDOS],
  ["1683758575782-a632dbbe9eed", "giorgiotrovato", "3c7tpmlJxXo", "sport", ABDOS],
  ["1598971457999-ca4ef48a9a71", "gcowie", "ISg1JhN_vFk", "sport", POMPES],
  ["1764426445448-95103b0024a6", "miinrad", "6DD1mLk6ae0", "sport", POMPES],
  ["1760084081757-6f918c08403b", "rahulguptafit4soul", "2rZ4nhCdQNc", "sport", POMPES],
  ["1584735935682-2f2b69dff9d2", "kellysikkema", "IZOAOjvwhaM", "sport", /[ée]lastique|bande|halt[èe]re/i],
].map(([numero, auteur, page, rayon, titres]) => ({ numero, auteur, page, rayon, titres, fois: 0 }));
export const ANNEAUX = { numero: "1772450014180-39e8de531a57", auteur: "wolfart32", page: "_nq5UfCCVe0" };

/** À appeler une fois : chaque fiche reçoit la photo la moins utilisée parmi celles qui vont à son titre, deux fois au plus (une pour les pompes, toutes sur le même rayon). */
export function distribuer(fiches, rayonDe) {
  const pour = new Map();
  for (const f of fiches) {
    const p = PHOTOS.filter((p) => p.rayon === rayonDe(f) && p.fois < (p.titres === POMPES ? 1 : 2) && p.titres.test(f.titre)).sort((a, b) => a.fois - b.fois)[0];
    if (p) { p.fois++; pour.set(f.code, p); }
  }
  return pour;
}
/** Une photo qui apparaît une fois chargée ; si elle ne vient pas (pas d'internet), la couleur du fond reste. */
export function photo(p, { l = 560, h = 0 } = {}) {
  const i = new Image();
  i.alt = "";
  i.decoding = "async";
  i.className = "photo";
  i.addEventListener("load", () => i.classList.add("la"));
  i.src = `https://images.unsplash.com/photo-${p.numero}?auto=format&q=72&w=${l}${h ? `&h=${h}&fit=crop` : ""}`;
  if (i.complete) i.classList.add("la");
  return i;
}
export function credit(p) {
  const a = document.createElement("a");
  a.className = "credit";
  a.href = `https://unsplash.com/photos/${p.page}`;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.textContent = `Photo d’ambiance : ${p.auteur}, Unsplash`;
  return a;
}

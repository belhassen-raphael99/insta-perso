// Photos d'ambiance, licence Unsplash (gratuite, https://unsplash.com/license). Affichées depuis Unsplash, pas copiées sur le Mac.
// Ce ne sont PAS les photos des posts. [numéro, auteur, page, teinte sombre tirée de la photo]
const SOMBRE = {
  pain: ["1609970957077-6baa39b4a749", "svebar15", "y60g_hGnKQM", "#2b1a12"],
  salade: ["1542528406-f04308dcf0a1", "louishansel", "fg5DDCrybjA", "#1b1422"],
  poulet: ["1518492104633-130d0cc84637", "tjsocoz", "Bs_4ce9_w0I", "#2a170c"],
  viande: ["1445979323117-80453f573b71", "yvonn3my", "xKSRpUH0VZo", "#1e1a22"],
  poisson: ["1519708227418-c8fd9a32b7a2", "_carolineattwood", "bpPTlXWTOvg", "#1a1c21"],
  sauce: ["1777891257688-cdf5c386bbb2", "husien_bisky1", "-AlYYc8JRAs", "#1f1b17"],
  sucre: ["1605807646983-377bc5a76493", "umeshsonii", "LDnmyOaA-ew", "#22130f"],
  legume: ["1766701753139-352e46e51c01", "cranky_bear", "JYnuDMMq68Q", "#26150d"],
  menu: ["1688437307687-fe226bddfab1", "zaccain", "HCFqhYC_Hvw", "#24160e"],
  s: ["1629321962567-e15cd77bb5ec", "sfkopstein", "wn8L0Exu3v8", "#2c1509"],
  r: ["1515767469761-7dfe9419dd67", "alexandermils", "7xtcz4IDs50", "#210b10"],
  e: ["1499636136210-6f4ee915583e", "foodess", "OfdDiqx8Cz8", "#26180f"],
  q: ["1518133299975-8e1b628e1cfd", "sugercoatit", "ufs4w3Jn73I", "#2a0f10"],
};
const CLAIR = {
  pain: ["1620416328855-f56e4e98637b", "megxallen", "oQpvta3hD2g"],
  salade: ["1749280446363-0da74cde0e75", "gaiacoffee", "eKq-XfBf3WA"],
  poulet: ["1594221708779-94832f4320d1", "hayleyryczek", "HQ22vVXhWcc"],
  viande: ["1608500218987-0f2b3be34b47", "nate_dumlao", "gbtQfadV5qY"],
  poisson: ["1560717845-968823efbee1", "micheile", "t05q7TZObzc"],
  sauce: ["1591299177061-2151e53fcaea", "nicubarbaros", "FBbGyco88GU"],
  sucre: ["1517427294546-5aa121f68e8a", "willecholz", "P_l1bJQpQF0"],
  legume: ["1560424437-af58140712ad", "amy_meegan", "SbEIB-pg60k"],
  menu: ["1606660023296-81d67734170a", "heftiba", "16SJwUFgWCw"],
  s: ["1557735637-76a1ca3c00be", "moniqa", "mJS5i0N4seM"],
  r: ["1511690743698-d9d85f2fbf38", "edgarraw", "4Q_xlBOaCso"],
  e: ["1506184341422-6cc152ae474b", "pamslens", "mo7y6AO_r5I"],
  q: ["1674865689368-8b1be7a25210", "robertaky", "4_PbgT0Rr2g"],
};
const choix = (cle, clair) => (clair ? CLAIR : SOMBRE)[cle];
export const teinte = (cle) => SOMBRE[cle][3];
export const adressePhoto = (cle, { clair = false, l = 1200, h = 0 } = {}) =>
  `https://images.unsplash.com/photo-${choix(cle, clair)[0]}?auto=format&q=72&w=${l}${h ? `&h=${h}&fit=crop` : ""}`;
/** Une photo qui apparaît une fois chargée ; si elle ne vient pas, la couleur du fond reste. */
export function photo(cle, options = {}) {
  const i = new Image();
  i.alt = "";
  i.decoding = "async";
  i.className = "photo";
  i.addEventListener("load", () => i.classList.add("la"));
  i.src = adressePhoto(cle, options);
  if (i.complete) i.classList.add("la");
  return i;
}
export function credit(cle, clair = false) {
  const [, auteur, page] = choix(cle, clair), a = document.createElement("a");
  a.className = "credit";
  a.href = `https://unsplash.com/photos/${page}`;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.textContent = `Photo d'ambiance : ${auteur}, Unsplash`;
  return a;
}

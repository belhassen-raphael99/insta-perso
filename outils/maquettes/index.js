import { parFraicheur } from "./commun.js";
import { photo } from "./photos.js";
import { rubans } from "./rubans.js";

const image = (nom) => document.querySelector(`.${nom} .image`), [un, deux, trois] = parFraicheur();
image("cinema").append(photo("salade", { l: 900, h: 1100 }));
image("brume").append(rubans(un, { clair: true, brins: 34 }));
for (const s of [deux, trois]) { const livre = document.createElement("i"); livre.append(rubans(s, { axe: "y", brins: 18 })); image("galerie").append(livre); }
const plat = document.createElement("i");
plat.append(photo("poisson", { clair: true, l: 400, h: 560 }));
image("galerie").append(plat);

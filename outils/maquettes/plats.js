// Les plats vus du dessus, dessinés en code. Un dessin par catégorie, toujours identique (hasard à graine fixe).
let graine = 1;
const alea = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
const entre = (a, b) => a + alea() * (b - a);
const choix = (l) => l[Math.floor(alea() * l.length)];
const fois = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const dans = (r, ry = r) => { const a = entre(0, Math.PI * 2), k = Math.sqrt(alea()); return [100 + Math.cos(a) * k * r, 100 + Math.sin(a) * k * ry]; };
const rond = (x, y, r, c, plus = "") => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${c}" ${plus}/>`;
const g = (x, y, a, dedans, k = 1) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(0)}) scale(${k.toFixed(2)})">${dedans}</g>`;

const VERTS = ["#2f7a3c", "#478f3f", "#6fae4b", "#97c463", "#3b8550"];
const feuille = (x, y, k, c) => g(x, y, entre(0, 360), `<path d="M-15 0C-10-11 8-12 16 0 8 12-10 11-15 0Z" fill="${c}"/><path d="M-13 0H13" stroke="#ffffff" stroke-opacity=".28" stroke-width="1.1"/>`, k);
const brin = (x, y, k = 1) => g(x, y, entre(0, 360), `<path d="M0 0C6-3 12-3 18 0" stroke="#3b7a36" stroke-width="1.3" fill="none"/>${fois(5, (i) => `<ellipse cx="${3 + i * 3.6}" cy="${i % 2 ? -3.4 : 3}" rx="2.9" ry="1.7" fill="${VERTS[i % 3]}" transform="rotate(${i % 2 ? -40 : 40} ${3 + i * 3.6} ${i % 2 ? -3.4 : 3})"/>`)}`, k);
const citron = (x, y, r) => `${rond(x, y, r, "#f3cf3a")}${rond(x, y, r * 0.84, "#fdf3b4")}${fois(8, (i) => `<path d="M${x} ${y}L${x + Math.cos(i * 0.785) * r * 0.78} ${y + Math.sin(i * 0.785) * r * 0.78}" stroke="#f3cf3a" stroke-width="1.2"/>`)}`;
const tomate = (x, y, r) => `${rond(x, y, r, "#d8321f")}${rond(x, y, r * 0.78, "#ee6a4d")}${fois(5, (i) => rond(x + Math.cos(i * 1.256) * r * 0.45, y + Math.sin(i * 1.256) * r * 0.45, r * 0.2, "#f9c98b"))}`;
const concombre = (x, y, r) => `${rond(x, y, r, "#3f8a43")}${rond(x, y, r * 0.86, "#d7edb4")}${fois(7, (i) => rond(x + Math.cos(i * 0.9) * r * 0.42, y + Math.sin(i * 0.9) * r * 0.42, r * 0.1, "#b6d488"))}`;
const patate = (x, y, k) => g(x, y, entre(0, 360), `<rect x="-9" y="-7" width="18" height="14" rx="5" fill="#e9c05a"/><rect x="-7.5" y="-5.5" width="13" height="7" rx="3.5" fill="#f6dc8e"/>`, k);
const carotte = (x, y, r) => `${rond(x, y, r, "#df6d1f")}${rond(x, y, r * 0.66, "#f49a4a")}${rond(x, y, r * 0.22, "#df6d1f")}`;
const assiette = (r, bord = "#ffffff", fond = "#f4f6f8") => `${rond(100, 100, r, bord)}${rond(100, 100, r - 1, "none", 'stroke="#c9d1da" stroke-width="1.2"')}${rond(100, 100, r * 0.8, fond)}${rond(100, 100, r * 0.8, "none", 'stroke="#d5dce3" stroke-width="1.6"')}`;

const DESSINS = {
  salade: () => `${rond(100, 100, 94, "#2b5fa6")}${rond(100, 100, 94, "none", 'stroke="#1f4a86" stroke-width="2"')}${rond(100, 100, 84, "#3a6d35")}
    ${fois(88, () => feuille(...dans(74), entre(0.7, 1.15), choix(VERTS)))}
    ${fois(8, () => concombre(...dans(62), entre(8, 11)))}${fois(7, () => tomate(...dans(62), entre(8, 11)))}
    ${fois(16, () => feuille(...dans(66), entre(0.5, 0.8), choix(VERTS)))}
    ${fois(34, () => { const [x, y] = dans(66); return rond(x, y, 2.7, "#a30f3a") + rond(x - 0.8, y - 0.9, 0.8, "#f3a6bb"); })}`,

  poisson: () => `<ellipse cx="100" cy="100" rx="97" ry="72" fill="#fff"/><ellipse cx="100" cy="100" rx="96" ry="71" fill="none" stroke="#c9d1da" stroke-width="1.4"/>
    <ellipse cx="100" cy="100" rx="82" ry="58" fill="#b9351a"/><ellipse cx="100" cy="98" rx="76" ry="52" fill="#d14a22"/>
    ${fois(16, () => rond(...dans(72, 48), entre(3, 5), "#e7bf62"))}
    ${[[62, 84, -14], [106, 78, 10], [142, 98, -6], [84, 122, 16], [124, 126, -12]].map(([x, y, a]) => g(x, y, a, `<path d="M-23-5C-18-17 14-18 23-4 24 8 10 15-6 14-20 13-27 5-23-5Z" fill="#f1d3bd"/><path d="M-23-5C-18-17 14-18 23-4 12-10-10-11-23-5Z" fill="#8b97a3"/>${fois(4, (i) => `<path d="M${-13 + i * 9}-6C${-10 + i * 9} 1 ${-11 + i * 9} 6 ${-14 + i * 9} 11" stroke="#dba98b" stroke-width="1.5" fill="none"/>`)}`)).join("")}
    ${citron(52, 116, 13)}${citron(150, 70, 12)}${fois(13, () => brin(...dans(68, 44), 0.75))}`,

  viande: () => `<rect x="-2" y="86" width="26" height="28" rx="10" fill="#23262d"/><rect x="176" y="86" width="26" height="28" rx="10" fill="#23262d"/>
    ${rond(100, 100, 90, "#2b2f37")}${rond(100, 100, 90, "none", 'stroke="#454b56" stroke-width="3"')}${rond(100, 100, 77, "#4a1f10")}${rond(100, 100, 72, "#6b2f17")}
    ${fois(15, () => patate(...dans(62), entre(0.95, 1.25)))}${fois(12, () => carotte(...dans(62), entre(6.5, 9)))}
    ${[[74, 70, 8], [118, 64, -18], [140, 102, 30], [104, 108, -8], [66, 112, 22], [94, 146, 12], [130, 140, -24]].map(([x, y, a]) => g(x, y, a, `<path d="M-20-9C-16-19 12-20 19-11 25-1 20 13 8 16-8 19-21 12-22 2Z" fill="#74351d"/><path d="M-16-9C-11-15 9-16 15-9 8-11-6-10-16-9Z" fill="#b16a43"/>${fois(3, (i) => `<path d="M${-13 + i * 10}-3C${-9 + i * 10} 3 ${-10 + i * 10} 7 ${-14 + i * 10} 11" stroke="#522312" stroke-width="1.6" fill="none"/>`)}`, 1.05)).join("")}
    ${fois(9, () => brin(...dans(56), 0.9))}`,

  poulet: () => `<rect x="6" y="28" width="188" height="144" rx="20" fill="#b9c2cc"/><rect x="6" y="28" width="188" height="144" rx="20" fill="none" stroke="#95a0ac" stroke-width="2"/><rect x="18" y="40" width="164" height="120" rx="12" fill="#8a4f22"/>
    ${fois(20, () => patate(entre(30, 170), entre(50, 150), entre(0.9, 1.2)))}${fois(9, () => { const x = entre(30, 170), y = entre(50, 150); return `<path d="M${x - 9} ${y}a9 9 0 0 1 18 0" stroke="#8e2f5c" stroke-width="3.2" fill="none" transform="rotate(${entre(0, 360).toFixed(0)} ${x} ${y})"/>`; })}
    ${[[52, 72, -24], [102, 64, 12], [148, 78, -40], [66, 122, 30], [118, 124, -14], [154, 130, 22]].map(([x, y, a]) => g(x, y, a, `<rect x="17" y="-3.4" width="19" height="6.8" rx="3" fill="#f4ead7"/><circle cx="36" cy="-3" r="4.2" fill="#f4ead7"/><circle cx="36" cy="3.4" r="4.2" fill="#f4ead7"/><path d="M-25 0C-25-15-5-20 10-9L23-3V4L10 10C-5 20-25 15-25 0Z" fill="#b8621a"/><path d="M-20-2C-18-12-4-14 8-6 -2-7-12-6-20-2Z" fill="#eaa445"/>`, 0.98)).join("")}
    ${fois(10, () => brin(entre(34, 150), entre(54, 148), 0.95))}`,

  legume: () => `${rond(100, 100, 92, "#c2413a")}${rond(100, 100, 92, "none", 'stroke="#98302b" stroke-width="2"')}${rond(100, 100, 81, "#e0b03a")}
    ${fois(420, () => g(...dans(76), entre(0, 180), `<rect x="-4.6" y="-1.3" width="9.2" height="2.6" rx="1.3" fill="${choix(["#f4cf58", "#f9dd7c", "#eabf3f", "#fbe7a0"])}"/>`))}
    ${fois(15, () => rond(...dans(62), entre(3.6, 4.8), "#4d8f3e"))}${fois(11, () => carotte(...dans(60), entre(4.5, 6)))}${fois(12, () => brin(...dans(60), 0.8))}`,

  pain: () => `${g(100, 100, -8, `<rect x="-94" y="-66" width="188" height="132" rx="16" fill="#b98250"/><rect x="-94" y="-66" width="188" height="132" rx="16" fill="none" stroke="#936338" stroke-width="2"/>${fois(8, (i) => `<path d="M-88 ${-54 + i * 15.5}C-30 ${-60 + i * 15.5} 30 ${-46 + i * 15.5} 88 ${-54 + i * 15.5}" stroke="#a56f40" stroke-width="1.4" fill="none"/>`)}
      ${[-31, 31].map((y) => `<ellipse cx="0" cy="${y + 4}" rx="80" ry="26" fill="#7c4a22" opacity=".35"/>${fois(9, (i) => { const t = (i - 4) / 4, k = 1 - t * t * 0.52; return `${g(t * 64, y - 7 * k, 34, `<ellipse rx="${19 * k + 3}" ry="${12.5 * k + 2}" fill="#b4661c"/><ellipse cy="-1" rx="${17 * k + 2}" ry="${10 * k + 1.5}" fill="#dc9433"/><ellipse cx="-2" cy="-4" rx="${10 * k}" ry="${3.6 * k}" fill="#f4c46c"/>`)}${g(t * 64 + 6, y + 7 * k, -34, `<ellipse rx="${19 * k + 3}" ry="${12.5 * k + 2}" fill="#a95d18"/><ellipse cy="-1" rx="${17 * k + 2}" ry="${10 * k + 1.5}" fill="#d48a2b"/><ellipse cx="-2" cy="-4" rx="${10 * k}" ry="${3.6 * k}" fill="#efba5e"/>`)}`; })}${fois(52, () => g(entre(-66, 66), y + entre(-14, 14), entre(0, 180), '<ellipse rx="1.9" ry="1" fill="#fdf2d6"/>'))}`).join("")}`)}`,

  sauce: () => `${[[62, 66, 44, "#b52a1a", "#e2583a"], [140, 76, 40, "#3f7d35", "#78ae4c"], [94, 144, 42, "#e3d2b3", "#faf1df"]].map(([x, y, r, c, d], n) => `${rond(x, y, r, "#fff")}${rond(x, y, r - 1, "none", 'stroke="#c9d1da" stroke-width="1.4"')}${rond(x, y, r * 0.8, c)}<path d="M${x - r * 0.5} ${y}C${x - r * 0.4} ${y - r * 0.6} ${x + r * 0.5} ${y - r * 0.55} ${x + r * 0.45} ${y}C${x + r * 0.4} ${y + r * 0.45} ${x - r * 0.2} ${y + r * 0.4} ${x - r * 0.15} ${y}" stroke="${d}" stroke-width="${r * 0.15}" fill="none" stroke-linecap="round"/>${fois(9, () => rond(x + entre(-0.5, 0.5) * r, y + entre(-0.5, 0.5) * r, 1.5, n === 2 ? "#b3402a" : "#f7e3b0"))}`).join("")}`,

  sucre: () => `${assiette(94)}${fois(8, (i) => { const a = i * 45 + 22.5, ecart = i === 0 ? 15 : 1.6, r = (a * Math.PI) / 180; return `<g transform="translate(${100 + Math.cos(r) * ecart} ${100 + Math.sin(r) * ecart}) rotate(${a})"><path d="M0 0L64.7-26.8A70 70 0 0 1 64.7 26.8Z" fill="#4d2413"/><path d="M4 0L60-23.4A65 65 0 0 1 60 23.4Z" fill="#6c3620"/><path d="M14-3L52-18" stroke="#8f5334" stroke-width="2.4" stroke-linecap="round"/><circle cx="51" cy="0" r="8.5" fill="#fff5e8"/><circle cx="51" cy="0" r="5.6" fill="${i % 2 ? "#c01e3c" : "#33316b"}"/><circle cx="49.5" cy="-1.8" r="1.5" fill="#ffffff" opacity=".7"/></g>`; })}${fois(26, () => { const a = entre(0, 6.28); return rond(100 + Math.cos(a) * entre(78, 88), 100 + Math.sin(a) * entre(78, 88), 1.3, "#6c3620"); })}`,

  menu: () => `${g(16, 100, 0, `<rect x="-3" y="-20" width="6" height="72" rx="3" fill="#aeb8c4"/>${fois(4, (i) => `<rect x="${-8.5 + i * 4.7}" y="-62" width="2.8" height="34" rx="1.4" fill="#aeb8c4"/>`)}<path d="M-8.5-32H8.4C8.4-22 4-18 0-18S-8.5-22-8.5-32Z" fill="#aeb8c4"/>`)}${g(184, 100, 0, '<rect x="-3" y="0" width="6" height="52" rx="3" fill="#aeb8c4"/><path d="M-3 4V-62C8-56 9-20 3 4Z" fill="#c1cad4"/>')}
    ${assiette(76)}${g(100, 100, -7, `<rect x="-34" y="-46" width="68" height="92" rx="3" fill="#fffdf6" stroke="#d9d2bf" stroke-width="1"/><path d="M-16-32H16" stroke="#2b5fa6" stroke-width="4" stroke-linecap="round"/>${[-16, -5, 6, 17, 28].map((y, i) => `<path d="M${-22 + (i % 2) * 4} ${y}H${22 - (i % 2) * 6}" stroke="#8d97a5" stroke-width="2.2" stroke-linecap="round"/>`).join("")}`)}`,
};

const ORDRE = Object.keys(DESSINS);
const faits = {};
/** Un élément <svg> décoratif pour une catégorie. */
export function plat(cat) {
  if (!faits[cat]) {
    graine = 97 + ORDRE.indexOf(cat) * 1301;
    faits[cat] = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -2 212 204" aria-hidden="true">${DESSINS[cat]()}</svg>`, "image/svg+xml").documentElement;
  }
  return faits[cat].cloneNode(true);
}

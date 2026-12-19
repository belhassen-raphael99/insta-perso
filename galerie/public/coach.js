// La séance du coach (outils/coach.ts) : ses exercices viennent des posts de sport, et ce qui n'en vient pas est dit.
import { adresse, apercu, h, jour, lienPost, motAMot, pluriel, post } from "./outils.js";

/** Absente tant qu'aucune séance n'a été composée : le lien ne s'affiche pas. */
export const seanceCoach = await fetch("/api/coach.json").then((r) => (r.ok ? r.json() : null)).catch(() => null);

const PARTIES = { echauffement: "Échauffement", corps: "Séance", etirements: "Étirements" };
const total = (blocs) => blocs.reduce((t, b) => t + b.minutes, 0);

function bloc(b) {
  const p = b.code && post(b.code);
  const d = h("details", {}, h("summary", {}, h("strong", { dir: "auto" }, b.nom), h("time", {}, `${b.minutes}\u00a0min`),
    h("span", {}, !b.code && h("em", {}, "Hors de tes posts. "), b.video && h("em", {}, "À suivre dans la vidéo. "), [b.dose, b.conseil].filter(Boolean).join(". "))));
  d.addEventListener("toggle", () => {
    if (!d.open || d.children.length > 1) return;
    d.append(h("div.dedans", {}, !b.code ? h("p.note", {}, "Proposé par le coach : ce mouvement ne vient d’aucun de tes posts.")
      : !p ? h("p.note", {}, "Le post de cet exercice n’est plus dans la Galerie.")
      : [h("p", {}, "Vient du post de ", h("a", { href: adresse("seance", b.code) }, `@${p.auteur}`), b.dosePost && [", qui dit : ", h("span", { dir: "auto" }, b.dosePost)], "."),
        b.video && h("p.note", {}, "Le texte du post ne donne pas les exercices : ils sont dans la vidéo."),
        motAMot(b.code), h("div.actions", {}, lienPost(b.code)), apercu(b.code)]));
  });
  return d;
}

export function pageCoach() {
  const s = seanceCoach, minutes = total(s.blocs), venus = s.blocs.filter((b) => b.code).length, hors = s.blocs.length - venus;
  const livre = h("div.livre.resume.fonce", { vars: { "--t": 200 } }, h("strong", {}, s.titre), h("small", {}, h("span", {}, `${minutes}\u00a0minutes`), h("span", {}, `Séance du coach, ${jour(s.le)}`)));
  return { nom: s.titre, livre, page: [
    h("p.grande", {}, `${minutes}\u00a0minutes, échauffement et étirements compris.`),
    h("p.ligne", {}, `${pluriel(venus, "exercice")} de tes posts`, hors > 0 && `, ${hors} hors de tes posts`, `. Composée le ${jour(s.le)}`, s.envie && [" pour : ", h("span", { dir: "auto" }, s.envie)], "."),
    Object.entries(PARTIES).map(([cle, nom]) => {
      const blocs = s.blocs.filter((b) => b.partie === cle);
      return blocs.length > 0 && [h("h2", {}, `${nom}, ${total(blocs)}\u00a0min`), h("div.sources", {}, blocs.map(bloc))];
    }),
    h("p.note", {}, "Les exercices viennent de tes posts de sport, sauf ceux marqués « hors de tes posts ». Les durées, les doses et les conseils sont du coach, pas des posts. Une séance ne dépasse jamais 45 minutes."),
    h("p.note", {}, "Pour une autre séance, sur le Mac : node outils/coach.ts seance"),
  ] };
}

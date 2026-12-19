import { collectResultData } from "./model.js";
import { dataAnchor } from "../../navigation/link.js";
import { createElement } from "../../foundation/element.js";
import { appendDataImage } from "../../media/image.js";
function buildResultCard(source) {
  const data = collectResultData(source);
  if (!data.href || data.teams.length < 2) return null;
  const card = dataAnchor(data.href, "md3r-match-card");
  const sides = data.teams.map((team, index) => {
    const side = createElement("span", "md3r-team md3r-team-" + (index + 1));
    if (team.logo) appendDataImage(side, team.logo, "md3r-team-logo", "");
    const name = createElement("span", "md3r-team-name", team.name || "TBD");
    if (team.won) name.classList.add("md3r-winner");
    side.append(name);
    return side;
  });
  const score = createElement("span", "md3r-score", data.score || "—");
  const event = createElement("span", "md3r-event");
  if (data.eventLogo) appendDataImage(event, data.eventLogo, "md3r-event-logo", "");
  event.append(createElement("span", "md3r-event-name", data.event || "Counter-Strike"));
  const meta = createElement("span", "md3r-meta");
  if (data.stars) meta.append(createElement("span", "md3r-stars", "★".repeat(Math.min(data.stars, 5))));
  if (data.format) meta.append(createElement("span", "md3r-format", data.format));
  card.append(sides[0], score, sides[1], event, meta);
  return card;
}
export {
  buildResultCard
};

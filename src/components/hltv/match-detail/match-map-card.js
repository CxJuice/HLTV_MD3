import { createElement } from '../../foundation/element.js';
import { createCard } from '../../containment/card.js';
import { sourceText, sourceImage } from '../../../data/source.js';
import { appendDataImage } from '../../media/image.js';
import { dataAnchor } from '../../navigation/link.js';
import { nodeText } from '../../foundation/text.js';
import { resultMapArtwork, appendResultMapImage } from '../media/map-art.js';

function buildMatchMapCard(mapSourceCard) {
  const map = createCard({ tag: "article", className: "md3md-map-card", label: void 0 });
  const fallbackImage = sourceImage(mapSourceCard, ".minimap", 360);
  const mapName = sourceText(mapSourceCard, [".mapname"]) || fallbackImage?.alt || "Map";
  const prediction = mapName.match(/^(.+?)\s+-\s+(\d{1,3})%$/);
  const mapImage = resultMapArtwork(prediction?.[1] || mapName, fallbackImage);
  const mapHead = createElement("div", "md3md-map-heading");
  if (mapImage) appendResultMapImage(mapHead, mapImage, fallbackImage, "md3md-map-image", "");
  const title = createElement("h3", "md3md-map-name");
  if (prediction && Number(prediction[2]) <= 100) {
    const rate = prediction[2] + "%";
    title.style.setProperty("--map-chance", rate);
    const separator = createElement("span", "md3md-map-separator", " - ");
    separator.hidden = true;
    title.append(createElement("span", "", prediction[1]), separator, createElement("span", "md3md-map-rate", rate));
  } else title.textContent = mapName;
  mapHead.append(title);
  map.append(mapHead);
  const teams = createElement("div", "md3md-map-teams");
  [".results-left", ".results-right"].forEach((teamSelector) => {
    const teamSource = mapSourceCard.querySelector(teamSelector);
    if (!teamSource) return;
    const team = createElement("div", "md3md-map-team" + (teamSource.classList.contains("won") ? " is-winner" : ""));
    const logo = sourceImage(teamSource, ".logo", 48);
    if (logo) appendDataImage(team, logo, "md3md-map-team-logo", logo.alt);
    const name = createElement("span", "md3md-map-team-name");
    name.append(createElement("span", "md3md-team-name-text", sourceText(teamSource, [".results-teamname"]) || "Team"));
    if (teamSource.classList.contains("pick")) name.append(createElement("small", "md3md-pick-badge", "Pick"));
    team.append(name);
    team.append(createElement("strong", "md3md-map-score", sourceText(teamSource, [".results-team-score"]) || "—"));
    teams.append(team);
  });
  map.append(teams);
  const halves = Array.from(mapSourceCard.querySelectorAll(".results-center-half-score > span")).filter((span) => /^\d+$/.test(nodeText(span)));
  if (halves.length) {
    const breakdown = createElement("dl", "md3md-map-halves");
    for (let index = 0; index + 1 < halves.length; index += 2) {
      const row = createElement("div");
      const sides = halves.slice(index, index + 2).map((span) => span.classList.contains("ct") ? "CT" : span.classList.contains("t") ? "T" : "").filter(Boolean);
      const label = index < 4 ? "H" + (index / 2 + 1) : "OT" + (halves.length > 6 ? " " + (index / 2 - 1) : "");
      const term = createElement("dt", "", label);
      if (sides.length) term.append(createElement("small", "", sides.join(" / ")));
      row.append(term, createElement("dd", "", nodeText(halves[index]) + " : " + nodeText(halves[index + 1])));
      breakdown.append(row);
    }
    map.append(breakdown);
  }
  const statsLink = mapSourceCard.querySelector(".results-stats[href]");
  if (statsLink) map.append(dataAnchor(statsLink.getAttribute("href"), "md3md-map-stats-link", "Map stats"));
  return map;
}
export { buildMatchMapCard };

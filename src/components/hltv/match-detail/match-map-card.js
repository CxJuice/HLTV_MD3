import { createElement } from '../../foundation/element.js';
import { createSvgElement } from '../../foundation/svg.js';
import { createCard } from '../../containment/card.js';
import { sourceText, sourceImage } from '../../../data/source.js';
import { appendDataImage } from '../../media/image.js';
import { dataAnchor } from '../../navigation/link.js';
import { nodeText } from '../../foundation/text.js';
import { resultMapArtwork, appendResultMapImage } from '../media/map-art.js';
import { isPendingMap } from './match-maps-model.js';

function pendingMapArtwork() {
  const svg = createSvgElement('svg', {
    class: 'md3md-map-pending', viewBox: '0 0 64 28',
    width: 64, height: 28, fill: 'currentColor', 'aria-hidden': 'true', focusable: 'false'
  });
  svg.append(
    createSvgElement('path', {
      opacity: 0.22,
      d: 'M0 0h14v5H7v5H0z M17 0h8v5h-4v6h-4z M0 18h5v5h9v5H0z M17 18h4v6h5v4h-9z M39 0h8v9h-4V5h-4z M50 0h14v10h-6V6h-8z M43 17h5v11h-9v-5h4z M51 21h7v-4h6v11H51z'
    }),
    createSvgElement('path', {
      d: 'M6 17h6v-5h9m22 3h10v-4h5', fill: 'none', stroke: 'currentColor',
      'stroke-width': 1.5, 'stroke-dasharray': '2 3', 'stroke-linecap': 'round', opacity: 0.75
    }),
    createSvgElement('circle', { cx: 32, cy: 14, r: 10 }),
    createSvgElement('path', {
      d: 'M29 11.5a3.1 3.1 0 1 1 4.8 2.5c-1.3.8-1.8 1.2-1.8 2.3M32 19.5v.1',
      stroke: 'var(--md-sys-color-on-primary)', 'stroke-width': 2.2, 'stroke-linecap': 'round', fill: 'none'
    })
  );
  return svg;
}

function buildMatchMapCard(mapSourceCard, position) {
  const map = createCard({ tag: "article", className: "md3md-map-card", label: void 0 });
  const fallbackImage = sourceImage(mapSourceCard, ".minimap", 360);
  const mapName = sourceText(mapSourceCard, [".mapname"]) || fallbackImage?.alt || "Map";
  const prediction = mapName.match(/^(.+?)\s+-\s+(\d{1,3})%$/);
  const artworkName = prediction?.[1] || mapName;
  const mapHead = createElement("div", "md3md-map-heading");
  if (isPendingMap(artworkName)) mapHead.append(pendingMapArtwork());
  else {
    // During the veto the name can change before the native banner does.
    const banner = /\/(?:tba|tbd)\.png(?:[?#]|$)/i.test(fallbackImage?.src) ? null : fallbackImage;
    const artwork = resultMapArtwork(artworkName, banner);
    const image = appendResultMapImage(mapHead, artwork, banner, "md3md-map-image", "");
    if (!banner) image?.addEventListener("error", () => image.remove(), { once: true });
  }
  const title = createElement("h3", "md3md-map-name");
  if (prediction && Number(prediction[2]) <= 100) {
    const rate = prediction[2] + "%";
    title.style.setProperty("--map-chance", rate);
    const separator = createElement("span", "md3md-map-separator", " - ");
    separator.hidden = true;
    title.append(createElement("span", "", prediction[1]), separator, createElement("span", "md3md-map-rate", rate));
  } else title.textContent = mapName;
  mapHead.append(title);
  if (position && isPendingMap(artworkName)) {
    mapHead.append(createElement("span", "md3md-pending-position", "Map " + position));
  }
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
  if (teams.childElementCount) map.append(teams);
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

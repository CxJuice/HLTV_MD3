import { homeStars, addHomeStars } from "./stars.js";
import { sourceHref, sourceText } from "../../../data/source.js";
import { collectTeamRows, homeMatchState } from "./model.js";
import { dataAnchor } from "../../navigation/link.js";
import { createElement } from "../../foundation/element.js";
import { appendDataImage } from "../../media/image.js";
import { syncHomeMatchScore } from "./sync-home-match-score.js";
function buildHomeMatch(source, { includeFinished = false, badges } = {}) {
  const href = sourceHref(source);
  const teams = collectTeamRows(source);
  const state = homeMatchState(source);
  if (!href || state === "finished" && !includeFinished) return null;
  if (!teams.length) {
    const placeholder = sourceText(source, [".placeholderrow"]);
    if (placeholder) teams.push({ name: placeholder, flag: null });
  }
  if (!teams.length) return null;
  const live = state === "live";
  const card = dataAnchor(href, "md3n-match-card");
  card.dataset.state = state;
  card.title = source.getAttribute("title") || "";
  if (state === "live" && source.hasAttribute("data-livescore-match")) card.setAttribute("data-livescore-match", source.getAttribute("data-livescore-match"));
  const eventName = (sourceText(source, [".eventname", ".event-name"]) || source.getAttribute("title") || "").replace(/^(?:HLTV recommended match|Two top \d+ teams.*?playing|Top \d+ team playing)\s*-\s*/i, "").trim();
  const stars = homeStars(source);
  if (eventName || stars) {
    const event = createElement("span", "md3n-match-event", eventName);
    event.title = eventName;
    addHomeStars(card, event, stars);
    card.append(event);
  }
  const rows = createElement("span", "md3n-match-teams");
  teams.forEach((team, index) => {
    const row = createElement("span", "md3n-match-team");
    badges?.(row, team.name, team.flag, team.id);
    if (team.flag) appendDataImage(row, team.flag, "md3n-flag");
    const name = createElement("span", "md3n-match-team-name", team.name);
    name.title = team.name;
    row.append(name);
    if (state !== "upcoming") {
      const score = createElement("span", "md3n-match-score");
      const value = createElement("strong", "md3n-current-score", "—");
      const nativeRow = source.querySelectorAll(".twoRowExtraRow")[index];
      const current = nativeRow?.querySelector("[data-livescore-current-map-score]");
      if (live && current) Array.from(current.attributes).filter((attr) => attr.name.startsWith("data-livescore-")).forEach((attr) => value.setAttribute(attr.name, attr.value));
      score.append(value);
      const nativeMaps = nativeRow?.querySelector("[data-livescore-maps-won-for]");
      if (live && nativeMaps) {
        const won = createElement("small", "md3n-maps-won");
        Array.from(nativeMaps.attributes).filter((attr) => attr.name.startsWith("data-livescore-")).forEach((attr) => won.setAttribute(attr.name, attr.value));
        score.append(createElement("small", "", "("), won, createElement("small", "", ")"));
      }
      row.append(score);
    }
    rows.append(row);
  });
  const status = createElement("span", "md3n-match-time", live ? "LIVE" : sourceText(source, [".middleExtra", ".match-time", ".matchTime"]) || "TBD");
  if (live) status.classList.add("is-live");
  card.append(rows, status);
  syncHomeMatchScore(card, source);
  return card;
}
export {
  buildHomeMatch
};

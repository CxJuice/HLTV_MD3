import { homeStars, addHomeStars, installStarFilter } from "./stars.js";
import { sourceHref, sourceText } from "../../../data/source.js";
import { collectTeamRows } from "./model.js";
import { dataAnchor } from "../../navigation/link.js";
import { createElement } from "../../foundation/element.js";
import { appendDataImage } from "../../media/image.js";
function buildHomeResult(source, badges) {
  const match = source.querySelector(".teambox");
  const href = sourceHref(match || source);
  const teams = collectTeamRows(match || source);
  if (!href || !teams.length) return null;
  const scores = Array.from(source.querySelectorAll(".twoRowExtraRow")).slice(0, 2).map((item) => item.textContent.trim());
  const eventName = sourceText(source, [".eventname"]);
  const card = dataAnchor(href, "md3n-result-card");
  const event = createElement("span", "md3n-result-event", eventName);
  event.title = eventName;
  addHomeStars(card, event, homeStars(source));
  card.append(event);
  const list = createElement("span", "md3n-result-teams");
  teams.forEach((team, index) => {
    const row = createElement("span", "md3n-result-team");
    badges?.(row, team.name, team.flag, team.id);
    if (team.flag) appendDataImage(row, team.flag, "md3n-flag");
    const name = createElement("span", "md3n-result-team-name", team.name);
    name.title = team.name;
    row.append(name);
    if (scores[index]) row.append(createElement("span", "md3n-result-score", scores[index]));
    list.append(row);
  });
  card.append(list);
  return card;
}
export function populateHomeResults(module, list, sources, badges) {
  // The server includes a longer, initially hidden history for the starred view.
  const visible = sources.filter(row => !row.matches('.hidden,.originally-hidden,[hidden],[aria-hidden="true"]') && row.style.display !== "none");
  const starred = sources.filter(row => homeStars(row) && (visible.includes(row) || row.matches(".originally-hidden"))).slice(0, 10);
  if (!visible.length && !starred.length) return false;
  const empty = createElement("p", "md3n-results-empty");
  empty.setAttribute("role", "status");
  module.content.append(list, empty);
  function show(enabled) {
    const rows = (enabled ? starred : visible).map(row => buildHomeResult(row, badges)).filter(Boolean);
    list.replaceChildren(...rows);
    empty.hidden = rows.length > 0;
    empty.textContent = enabled ? "No starred results available." : "No recent results available.";
    const description = module.section.querySelector(".md3n-home-card-description");
    if (description) description.textContent = rows.length + (enabled ? " starred" : " recent") + (rows.length === 1 ? " match" : " matches");
  }
  installStarFilter(module.section, "results", show);
  show(false);
  return true;
}

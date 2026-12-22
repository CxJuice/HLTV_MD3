import { matchesByCurrentFilters } from "./by-current-filters.js";
import { createElement } from "../../foundation/element.js";
import { buildMatchCard } from "./match-card.js";
import { pageState } from "../../../core/page-state.js";
export function matchCountLabel(total) {
  return total + (total === 1 ? " match" : " matches");
}
function buildMatchListSection(title, sourceRows, className, dateForRow) {
  const filtered = matchesByCurrentFilters(sourceRows, dateForRow);
  if (!filtered.length) return null;
  const section = createElement("section", "md3m-section " + (className || ""));
  section.append(createElement("h2", "md3m-section-title", title));
  const list = createElement("div", "md3m-match-list");
  filtered.forEach((source) => {
    const card = buildMatchCard(source);
    if (card) {
      list.append(card);
      const cards = pageState.matchCardsBySource.get(source) || [];
      cards.push(card);
      pageState.matchCardsBySource.set(source, cards);
    }
  });
  if (!list.childElementCount) return null;
  section.append(createElement("span", "md3m-match-count", matchCountLabel(list.childElementCount)), list);
  return section;
}
export {
  buildMatchListSection
};

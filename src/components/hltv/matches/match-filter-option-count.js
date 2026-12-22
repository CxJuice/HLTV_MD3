import { localMatchTime } from "./local-match-time.js";
import { isMatchDateInSelectedRange, matchDateFromSection } from "./model.js";
import { pageState } from "../../../core/page-state.js";

// Count the date range once per schedule rebuild, including rows hidden by
// other filters. A match can occur in both the day and tournament lists.
export function matchFilterCounts(matchRows) {
  const seenMatchIds = new Set();
  const counts = new Map([["star-selected", 0], ["ranked", 0], ["unranked", 0], ["Europe", 0], ["Asia", 0], ["Americas", 0]]);
  const events = new Map();
  const increment = (map, id) => map.set(id, (map.get(id) || 0) + 1);
  matchRows.forEach((row) => {
    const matchId = row.dataset.matchId || row;
    if (seenMatchIds.has(matchId)) return;
    if (pageState.selectedMatchDateRange.start) {
      const date = localMatchTime(row)?.day || matchDateFromSection(row.closest(".matches-list-section,.matches-event-wrapper"));
      if (!isMatchDateInSelectedRange(date)) return;
    }
    seenMatchIds.add(matchId);
    if (row.querySelector(".match-rating .fa-star:not(.faded)")) increment(counts, "star-selected");
    if (["ranked", "unranked"].includes(row.dataset.eventtype)) increment(counts, row.dataset.eventtype);
    if (["Europe", "Asia", "Americas"].includes(row.dataset.region)) increment(counts, row.dataset.region);
    if (row.dataset.eventId) increment(events, row.dataset.eventId);
  });
  return input => {
    if (counts.has(input.id)) return counts.get(input.id);
    return events.get(input.getAttribute("data-filter-value") || input.id) || 0;
  };
}

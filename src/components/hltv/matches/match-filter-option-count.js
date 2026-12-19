import { localMatchTime } from "./local-match-time.js";
import { collectMatchData, isMatchDateInSelectedRange, matchDateFromSection } from "./model.js";
function matchFilterOptionCount(matchRows, input) {
  const filterId = input.id || "";
  const eventId = input.getAttribute("data-filter-value") || filterId;
  const seenMatchIds = /* @__PURE__ */ new Set();
  let count = 0;
  matchRows.forEach((row) => {
    // Count available choices for the date range even if another filter hides them.
    const matchId = row.dataset.matchId || row;
    if (seenMatchIds.has(matchId)) return;
    const date = localMatchTime(row)?.day || matchDateFromSection(row.closest(".matches-list-section,.matches-event-wrapper"));
    if (!isMatchDateInSelectedRange(date)) return;
    seenMatchIds.add(matchId);
    if (filterId === "star-selected") {
      if ((collectMatchData(row)?.stars || 0) > 0) count += 1;
    } else if (filterId === "ranked" || filterId === "unranked") {
      if (row.dataset.eventtype === filterId) count += 1;
    } else if (["Europe", "Asia", "Americas"].includes(filterId)) {
      if (row.dataset.region === filterId) count += 1;
    } else if (row.dataset.eventId === eventId) {
      count += 1;
    }
  });
  return count;
}
export {
  matchFilterOptionCount
};

import { isMatchDateInSelectedRange, collectMatchData } from "./model.js";
function matchesByCurrentFilters(sourceRows, dateForRow) {
  const filterCard = document.querySelector("#hltv-md3-matches-root .md3m-filter-card");
  const selectedControls = Array.from(filterCard?.querySelectorAll(".md3m-checkbox") || []).filter((control) => control.checked);
  const selectedIds = new Set(selectedControls.map((input) => input.dataset.sourceFilterId || input.id.replace(/^md3m-filter-/, "")));
  const rankedOn = selectedIds.has("ranked");
  const unrankedOn = selectedIds.has("unranked");
  const starOnly = selectedIds.has("star-selected") || (!filterCard &&
    document.querySelector("#hltv-md3-matches-root .md3m-toolbar .md3m-filter-icon-button.is-active"));
  const regions = new Set(["Europe", "Asia", "Americas"].filter((region) => selectedIds.has(region)));
  const events = new Set(selectedControls.filter((input) => input.classList.contains("md3m-filter-event")).map((input) => input.value));
  return sourceRows.filter((source) => {
    const matchDate = typeof dateForRow === "function" ? dateForRow(source) : dateForRow;
    if (!isMatchDateInSelectedRange(matchDate)) return false;
    if (source.hidden || source.classList.contains("hidden")) return false;
    if (starOnly && (collectMatchData(source)?.stars || 0) < 1) return false;
    if ((rankedOn || unrankedOn) && !(rankedOn && source.dataset.eventtype === "ranked") && !(unrankedOn && source.dataset.eventtype === "unranked")) return false;
    if (regions.size && !regions.has(source.dataset.region || "")) return false;
    if (events.size && !events.has(source.dataset.eventId || "")) return false;
    return true;
  });
}
export {
  matchesByCurrentFilters
};

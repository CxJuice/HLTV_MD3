import { matchStartMinutes } from "./model.js";
import { sourceText } from "../../../data/source.js";
function sortMatchesForSchedule(rows, source) {
  const activeControl = document.querySelector("#hltv-md3-matches-root .md3m-sort-button.is-active");
  const timeMode = activeControl ? activeControl.dataset.md3SortTime === "true" : Array.from(source?.querySelectorAll("[matches-sort-by-toggle]") || []).some((toggle) => toggle.hasAttribute("data-chronologically") && (toggle.classList.contains("active") || toggle.getAttribute("aria-pressed") === "true" || toggle.querySelector("input:checked")));
  const indexedRows = rows.map((row, index) => ({ row, index, time: matchStartMinutes(row) }));
  if (timeMode) {
    return indexedRows.sort((a, b) => a.time - b.time || a.index - b.index).map(({ row }) => row);
  }
  const eventGroups = /* @__PURE__ */ new Map();
  indexedRows.forEach((item) => {
    const eventId = item.row.dataset.eventId || sourceText(item.row, [".match-event"]) || "unknown-" + item.index;
    if (!eventGroups.has(eventId)) eventGroups.set(eventId, []);
    eventGroups.get(eventId).push(item);
  });
  return Array.from(eventGroups.values()).flatMap((group) => group.sort((a, b) => a.time - b.time || a.index - b.index).map(({ row }) => row));
}
export {
  sortMatchesForSchedule
};

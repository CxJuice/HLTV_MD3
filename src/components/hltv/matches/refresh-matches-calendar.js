import { buildMatchesCalendar } from "./calendar.js";
import { updateMatchesDateRangeFields } from "./update-matches-date-range-fields.js";
import { pageFrame } from "../../../core/resources.js";
import { pageState } from "../../../core/page-state.js";
export function clearMatchesDateRange(root, source) {
  pageState.draftMatchDateRange = { start: "", end: "" };
  pageState.selectedMatchDateRange = { start: "", end: "" };
  refreshMatchesCalendar(root?.querySelector(".md3m-calendar"), source);
}
function refreshMatchesCalendar(calendar, calendarSource, focusDate = "") {
  const root = calendar?.closest("#hltv-md3-matches-root");
  const source = calendarSource?.closest(".matches-v4") || document.querySelector(".matches-v4");
  if (!root || !source) return;
  const currentCalendar = root.querySelector(".md3m-calendar");
  const freshCalendar = buildMatchesCalendar(source);
  if (currentCalendar && freshCalendar) currentCalendar.replaceWith(freshCalendar);
  updateMatchesDateRangeFields(root);
  if (focusDate) pageFrame(() => root.querySelector('[data-md3-calendar-day="' + CSS.escape(focusDate) + '"]')?.focus());
}
export {
  refreshMatchesCalendar
};

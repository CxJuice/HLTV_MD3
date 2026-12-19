import { pageState } from "../../../core/page-state.js";
import { refreshMatchesCalendar } from "./refresh-matches-calendar.js";
function selectMatchesCalendarDate(value, calendar, source) {
  if (!value) return;
  const { start, end } = pageState.draftMatchDateRange;
  if (!start || end && end !== start) {
    pageState.draftMatchDateRange = { start: value, end: "" };
  } else if (value < start) {
    pageState.draftMatchDateRange = { start: value, end: start };
  } else {
    pageState.draftMatchDateRange = { start, end: value };
  }
  refreshMatchesCalendar(calendar, source, value);
}
export {
  selectMatchesCalendarDate
};

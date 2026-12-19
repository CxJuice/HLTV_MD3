import { pageState } from "../../../core/page-state.js";
import { refreshMatchesCalendar } from "./refresh-matches-calendar.js";
function moveMatchesCalendarFocus(value, calendar, source) {
  pageState.selectedMatchCalendarMonth = value.slice(0, 7);
  refreshMatchesCalendar(calendar, source, value);
}
export {
  moveMatchesCalendarFocus
};
